import express, { Router, type IRouter } from "express";
import crypto from "crypto";
import { db } from "@workspace/db";
import {
  buildingsTable,
  buildingSurveysTable,
  storedSurveysTable,
  allianceOpportunitiesTable,
  problemAreasTable,
  problemReportsTable,
  watchLocationsTable,
  watchEventsTable,
  inquiriesTable,
  type StoredSurveyMetricRow,
} from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import {
  CreateBuildingBody,
  GetBuildingParams,
  UpdateBuildingSharingParams,
  UpdateBuildingSharingBody,
  CreateSurveyBody,
  DeleteSurveyParams,
  CreateProblemReportBody,
  SimulateWatchEventParams,
  SimulateWatchEventBody,
  CreateInquiryBody,
  IngestDeviceReadingBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

function computeRowScore(row: StoredSurveyMetricRow): number | null {
  const parts: Array<[number, number]> = [];
  if (typeof row.rsrpDbm === "number") {
    parts.push([clamp(((row.rsrpDbm + 120) / 40) * 100), 0.4]);
  }
  if (typeof row.sinrDb === "number") {
    parts.push([clamp((row.sinrDb / 20) * 100), 0.3]);
  }
  if (typeof row.downloadMbps === "number") {
    parts.push([clamp(((row.downloadMbps - 1) / 99) * 100), 0.3]);
  }
  if (!parts.length) return null;
  const totalWeight = parts.reduce((acc, [, w]) => acc + w, 0);
  const weighted = parts.reduce((acc, [v, w]) => acc + v * w, 0) / totalWeight;
  return Math.max(1, Math.round(weighted));
}

function isRetestDue(dateStr: string): boolean {
  if (!dateStr) return true;
  const d = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return false;
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 1);
  return d < cutoff;
}

// GET /api/summary
router.get("/summary", async (_req, res) => {
  const [buildings, surveys, opportunities, watchLocs, areas] =
    await Promise.all([
      db.select().from(buildingsTable),
      db.select().from(buildingSurveysTable),
      db.select().from(allianceOpportunitiesTable),
      db.select().from(watchLocationsTable),
      db.select().from(problemAreasTable),
    ]);

  const totalReadings = surveys.reduce((sum, s) => sum + s.pointsCount, 0);
  const privateScores = buildings
    .map((b) => b.privateScore)
    .filter((v): v is number => typeof v === "number");
  const avgPrivateScore = privateScores.length
    ? Math.round(
        privateScores.reduce((a, b) => a + b, 0) / privateScores.length,
      )
    : 78;
  const problemReportCount = areas.reduce((sum, a) => sum + a.reportCount, 0);

  res.json({
    totalBuildings: buildings.length,
    totalSurveys: surveys.length,
    totalReadings,
    openOpportunities: opportunities.length,
    watchLocations: watchLocs.length,
    problemReportCount,
    avgPrivateScore,
  });
});

// GET /api/buildings
router.get("/buildings", async (req, res) => {
  const search = String(req.query.search || "")
    .trim()
    .toLowerCase();
  const type = String(req.query.type || "All");
  const filter = String(req.query.filter || "All");
  const environment = String(req.query.environment || "All");

  const [buildings, allSurveys] = await Promise.all([
    db.select().from(buildingsTable).orderBy(buildingsTable.id),
    db
      .select()
      .from(buildingSurveysTable)
      .orderBy(desc(buildingSurveysTable.surveyDate)),
  ]);

  const surveysByBuilding = new Map<
    number,
    Array<{
      id: number;
      surveyDate: string;
      device: string;
      pointsCount: number;
      privateScore: number | null;
    }>
  >();

  for (const s of allSurveys) {
    const arr = surveysByBuilding.get(s.buildingId) ?? [];
    arr.push({
      id: s.id,
      surveyDate: s.surveyDate,
      device: s.device,
      pointsCount: s.pointsCount,
      privateScore: s.privateScore,
    });
    surveysByBuilding.set(s.buildingId, arr);
  }

  const mapped = buildings
    .map((b) => {
      const surveys = surveysByBuilding.get(b.id) ?? [];
      const retestDue = isRetestDue(b.latestSurveyDate);
      return {
        id: b.id,
        name: b.name,
        generalDescription: b.generalDescription,
        city: b.city,
        buildingType: b.buildingType as "Commercial" | "Residential",
        environment: (b.environment || "Indoor") as "Indoor" | "Outdoor" | "Campus",
        zoneType: b.zoneType ?? null,
        latitude: b.latitude ?? null,
        longitude: b.longitude ?? null,
        sharedBy: b.sharedBy,
        sharingLevel: b.sharingLevel as "private" | "summary" | "full",
        showBuildingName: b.showBuildingName,
        privateScore: b.privateScore,
        carrierAScore: b.carrierAScore,
        carrierBScore: b.carrierBScore,
        carrierCScore: b.carrierCScore,
        home5gMbps: b.home5gMbps,
        latestSurveyDate: b.latestSurveyDate,
        latestDevice: b.latestDevice,
        retestDue,
        surveys,
      };
    })
    .filter((b) => {
      if (type !== "All" && b.buildingType !== type) return false;
      if (environment !== "All" && b.environment !== environment) return false;
      if (filter === "Shared" && !b.sharedBy) return false;
      if (filter === "RetestDue" && !b.retestDue) return false;
      if (search) {
        const hay = [
          b.name,
          b.generalDescription,
          b.city,
          b.buildingType,
          b.latestDevice,
          ...b.surveys.map((s) => s.device),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

  res.json(mapped);
});

// POST /api/buildings
router.post("/buildings", async (req, res) => {
  const parsed = CreateBuildingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const data = parsed.data;

  const [created] = await db
    .insert(buildingsTable)
    .values({
      name: data.name,
      generalDescription:
        data.generalDescription ||
        `${data.buildingType} building in ${data.city}`,
      city: data.city,
      buildingType: data.buildingType,
      environment: data.environment || "Indoor",
      zoneType: data.zoneType || null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      streetAddressPrivate: data.streetAddressPrivate || null,
      sharedBy: null,
      sharingLevel: data.sharingLevel || "private",
      showBuildingName: data.showBuildingName ?? true,
      privateScore: null,
      carrierAScore: null,
      carrierBScore: null,
      carrierCScore: null,
      home5gMbps: data.home5gMbps ?? null,
      latestSurveyDate: today,
      latestDevice: "Pending survey",
    })
    .returning();

  res.status(201).json({
    id: created.id,
    name: created.name,
    generalDescription: created.generalDescription,
    city: created.city,
    buildingType: created.buildingType,
    environment: created.environment || "Indoor",
    zoneType: created.zoneType ?? null,
    latitude: created.latitude ?? null,
    longitude: created.longitude ?? null,
    sharedBy: created.sharedBy,
    sharingLevel: created.sharingLevel,
    showBuildingName: created.showBuildingName,
    privateScore: created.privateScore,
    carrierAScore: created.carrierAScore,
    carrierBScore: created.carrierBScore,
    carrierCScore: created.carrierCScore,
    home5gMbps: created.home5gMbps,
    latestSurveyDate: created.latestSurveyDate,
    latestDevice: created.latestDevice,
    retestDue: false,
    surveys: [],
  });
});

// GET /api/buildings/:id
router.get("/buildings/:id", async (req, res) => {
  const params = GetBuildingParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid building id" });
    return;
  }

  const [b] = await db
    .select()
    .from(buildingsTable)
    .where(eq(buildingsTable.id, params.data.id));
  if (!b) {
    res.status(404).json({ error: "Building not found" });
    return;
  }

  const surveys = await db
    .select()
    .from(buildingSurveysTable)
    .where(eq(buildingSurveysTable.buildingId, b.id))
    .orderBy(desc(buildingSurveysTable.surveyDate));

  res.json({
    id: b.id,
    name: b.name,
    generalDescription: b.generalDescription,
    city: b.city,
    buildingType: b.buildingType,
    environment: b.environment || "Indoor",
    zoneType: b.zoneType ?? null,
    latitude: b.latitude ?? null,
    longitude: b.longitude ?? null,
    sharedBy: b.sharedBy,
    sharingLevel: b.sharingLevel,
    showBuildingName: b.showBuildingName,
    privateScore: b.privateScore,
    carrierAScore: b.carrierAScore,
    carrierBScore: b.carrierBScore,
    carrierCScore: b.carrierCScore,
    home5gMbps: b.home5gMbps,
    latestSurveyDate: b.latestSurveyDate,
    latestDevice: b.latestDevice,
    retestDue: isRetestDue(b.latestSurveyDate),
    surveys: surveys.map((s) => ({
      id: s.id,
      surveyDate: s.surveyDate,
      device: s.device,
      pointsCount: s.pointsCount,
      privateScore: s.privateScore,
    })),
  });
});

// PATCH /api/buildings/:id/sharing
router.patch("/buildings/:id/sharing", async (req, res) => {
  const params = UpdateBuildingSharingParams.safeParse({
    id: Number(req.params.id),
  });
  const body = UpdateBuildingSharingBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid sharing update payload" });
    return;
  }

  const [updated] = await db
    .update(buildingsTable)
    .set({
      sharingLevel: body.data.sharingLevel,
      showBuildingName: body.data.showBuildingName,
    })
    .where(eq(buildingsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Building not found" });
    return;
  }

  const surveys = await db
    .select()
    .from(buildingSurveysTable)
    .where(eq(buildingSurveysTable.buildingId, updated.id))
    .orderBy(desc(buildingSurveysTable.surveyDate));

  res.json({
    id: updated.id,
    name: updated.name,
    generalDescription: updated.generalDescription,
    city: updated.city,
    buildingType: updated.buildingType,
    environment: updated.environment || "Indoor",
    zoneType: updated.zoneType ?? null,
    latitude: updated.latitude ?? null,
    longitude: updated.longitude ?? null,
    sharedBy: updated.sharedBy,
    sharingLevel: updated.sharingLevel,
    showBuildingName: updated.showBuildingName,
    privateScore: updated.privateScore,
    carrierAScore: updated.carrierAScore,
    carrierBScore: updated.carrierBScore,
    carrierCScore: updated.carrierCScore,
    home5gMbps: updated.home5gMbps,
    latestSurveyDate: updated.latestSurveyDate,
    latestDevice: updated.latestDevice,
    retestDue: isRetestDue(updated.latestSurveyDate),
    surveys: surveys.map((s) => ({
      id: s.id,
      surveyDate: s.surveyDate,
      device: s.device,
      pointsCount: s.pointsCount,
      privateScore: s.privateScore,
    })),
  });
});

// GET /api/surveys
router.get("/surveys", async (_req, res) => {
  const surveys = await db
    .select()
    .from(storedSurveysTable)
    .orderBy(desc(storedSurveysTable.surveyDate), desc(storedSurveysTable.id));

  res.json(
    surveys.map((s) => ({
      id: s.id,
      buildingName: s.buildingName,
      surveyDate: s.surveyDate,
      deviceUsed: s.deviceUsed,
      hasPrivateAddress: Boolean(s.streetAddressPrivate),
      sourceFileName: s.sourceFileName,
      extractionMethod: s.extractionMethod,
      isDemo: s.isDemo,
      rows: s.rows,
    })),
  );
});

// POST /api/surveys
router.post("/surveys", async (req, res) => {
  const parsed = CreateSurveyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const surveyDate = data.surveyDate || new Date().toISOString().slice(0, 10);
  const enrichedRows: StoredSurveyMetricRow[] = data.rows.map((r) => ({
    ...r,
    score: r.score ?? computeRowScore(r),
  }));

  const [created] = await db
    .insert(storedSurveysTable)
    .values({
      buildingName: data.buildingName,
      surveyDate,
      deviceUsed: data.deviceUsed || "Uploaded survey",
      streetAddressPrivate: data.streetAddressPrivate || null,
      sourceFileName: data.sourceFileName || "survey-upload.csv",
      extractionMethod: data.extractionMethod || "columns",
      isDemo: false,
      rows: enrichedRows,
    })
    .returning();

  res.status(201).json({
    id: created.id,
    buildingName: created.buildingName,
    surveyDate: created.surveyDate,
    deviceUsed: created.deviceUsed,
    hasPrivateAddress: Boolean(created.streetAddressPrivate),
    sourceFileName: created.sourceFileName,
    extractionMethod: created.extractionMethod,
    isDemo: created.isDemo,
    rows: created.rows,
  });
});

// DELETE /api/surveys/:id
router.delete("/surveys/:id", async (req, res) => {
  const params = DeleteSurveyParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid survey id" });
    return;
  }

  await db
    .delete(storedSurveysTable)
    .where(eq(storedSurveysTable.id, params.data.id));
  res.json({ deleted: true, id: params.data.id });
});

// GET /api/opportunities
router.get("/opportunities", async (req, res) => {
  const role = String(req.query.role || "all");
  const rows = await db
    .select()
    .from(allianceOpportunitiesTable)
    .orderBy(allianceOpportunitiesTable.id);

  const filtered = rows.filter((o) => {
    if (role === "survey") return o.surveyStatus === "needed";
    if (role === "build") return o.buildStatus === "needed";
    if (role === "manage") return o.manageStatus === "needed";
    return true;
  });

  res.json(
    filtered.map((o) => ({
      id: o.id,
      title: o.title,
      city: o.city,
      environment: o.environment || "Indoor",
      recommendedSolution: o.recommendedSolution || "Private 5G / CBRS",
      summary: o.summary,
      surveyStatus: o.surveyStatus,
      buildStatus: o.buildStatus,
      manageStatus: o.manageStatus,
    })),
  );
});

// GET /api/problem-reports/areas
router.get("/problem-reports/areas", async (_req, res) => {
  const areas = await db
    .select()
    .from(problemAreasTable)
    .orderBy(desc(problemAreasTable.reportCount));

  res.json(
    areas.map((a) => ({
      id: a.id,
      areaName: a.areaName,
      reportCount: a.reportCount,
      summary: a.summary,
      status: a.status,
    })),
  );
});

// POST /api/problem-reports
router.post("/problem-reports", async (req, res) => {
  const parsed = CreateProblemReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const [report] = await db
    .insert(problemReportsTable)
    .values({
      locationType: data.locationType,
      issues: data.issues,
      carrier: data.carrier || null,
      cityNeighborhood: data.cityNeighborhood.trim(),
      streetAddressPrivate: data.streetAddressPrivate?.trim() || null,
      floorRoomPrivate: data.floorRoomPrivate?.trim() || null,
      allowAdvocacy: data.allowAdvocacy,
      allowContact: Boolean(data.allowContact && data.allowAdvocacy),
      contactEmail:
        data.allowContact && data.allowAdvocacy
          ? data.contactEmail?.trim() || null
          : null,
    })
    .returning();

  const areaKey = data.cityNeighborhood.trim();
  const [existingArea] = await db
    .select()
    .from(problemAreasTable)
    .where(sql`lower(${problemAreasTable.areaName}) = lower(${areaKey})`);

  let newAreaCount = 1;
  if (existingArea) {
    const [updated] = await db
      .update(problemAreasTable)
      .set({
        reportCount: existingArea.reportCount + 1,
        updatedAt: new Date(),
      })
      .where(eq(problemAreasTable.id, existingArea.id))
      .returning();
    newAreaCount = updated.reportCount;
  } else {
    const [createdArea] = await db
      .insert(problemAreasTable)
      .values({
        areaName: areaKey,
        reportCount: 1,
        summary: `Mostly ${data.locationType.toLowerCase()}s. ${data.issues[0]}${data.carrier && data.carrier !== "Not sure" ? ` on ${data.carrier}` : ""}.`,
        status: "Gathering reports (5+ needed to publish)",
      })
      .returning();
    newAreaCount = createdArea.reportCount;
  }

  const hiddenFields: string[] = [];
  if (data.streetAddressPrivate?.trim()) hiddenFields.push("Street address");
  if (data.floorRoomPrivate?.trim()) hiddenFields.push("Floor or room");
  if (data.allowContact && data.contactEmail?.trim())
    hiddenFields.push("Email (shared only if a local company offers to help)");

  res.status(201).json({
    id: report.id,
    areaName: areaKey,
    newAreaCount,
    allowAdvocacy: data.allowAdvocacy,
    hiddenFields,
    message: data.allowAdvocacy
      ? `Recorded for ${areaKey}. Alliance members can use this report to prioritize surveys and advocate with the building owner or carrier.`
      : `Counted in the anonymous area total for ${areaKey}. No outreach will be made.`,
  });
});

// GET /api/watch/locations
router.get("/watch/locations", async (_req, res) => {
  const locs = await db
    .select()
    .from(watchLocationsTable)
    .orderBy(watchLocationsTable.id);
  res.json(
    locs.map((l) => ({
      id: l.id,
      name: l.name,
      status: l.status,
      statusDetail: l.statusDetail,
      currentMbps: l.currentMbps,
      planMbps: l.planMbps,
      uptime30d: l.uptime30d,
      outages30d: l.outages30d,
      backupBestCarrier: l.backupBestCarrier,
    })),
  );
});

// GET /api/watch/events
router.get("/watch/events", async (_req, res) => {
  const events = await db
    .select()
    .from(watchEventsTable)
    .orderBy(desc(watchEventsTable.id))
    .limit(12);
  res.json(
    events.map((e) => ({
      id: e.id,
      locationId: e.locationId,
      severity: e.severity,
      title: e.title,
      detail: e.detail,
      createdAt: e.createdAt.toISOString(),
    })),
  );
});

// POST /api/watch/locations/:id/simulate
router.post("/watch/locations/:id/simulate", async (req, res) => {
  const params = SimulateWatchEventParams.safeParse({
    id: Number(req.params.id),
  });
  const body = SimulateWatchEventBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid simulation payload" });
    return;
  }

  const [loc] = await db
    .select()
    .from(watchLocationsTable)
    .where(eq(watchLocationsTable.id, params.data.id));
  if (!loc) {
    res.status(404).json({ error: "Watch location not found" });
    return;
  }

  const nowTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  let nextStatus = "ok";
  let nextDetail = `Online · ${Math.round(loc.planMbps * 0.78)} Mbps`;
  let nextMbps = Math.round(loc.planMbps * 0.78);
  let nextOutages = loc.outages30d;
  let severity: "down" | "warn" | "info" = "info";
  let title = `${loc.name} connection restored`;
  let detail = `Today, ${nowTime} · Speed back to ${nextMbps} Mbps.`;

  if (body.data.eventType === "outage") {
    nextStatus = "down";
    nextDetail = `Offline since ${nowTime}`;
    nextMbps = 0;
    nextOutages = loc.outages30d + 1;
    severity = "down";
    title = `Internet down: SMS sent over cellular backup`;
    detail = `Today, ${nowTime} · ${loc.name} lost wired ISP connection. Logged automatically for provider report.`;
  } else if (body.data.eventType === "slow_wifi") {
    nextStatus = "warn";
    nextDetail = `Wi-Fi weak · 22 Mbps (ISP OK)`;
    nextMbps = 22;
    severity = "warn";
    title = `Wi-Fi slow at ${loc.name}: SMS sent`;
    detail = `Today, ${nowTime} · Wired ISP is healthy (${Math.round(loc.planMbps * 0.8)} Mbps). Local Wi-Fi access point is the bottleneck.`;
  }

  const [updatedLoc] = await db
    .update(watchLocationsTable)
    .set({
      status: nextStatus,
      statusDetail: nextDetail,
      currentMbps: nextMbps,
      outages30d: nextOutages,
      updatedAt: new Date(),
    })
    .where(eq(watchLocationsTable.id, loc.id))
    .returning();

  const [event] = await db
    .insert(watchEventsTable)
    .values({
      locationId: loc.id,
      severity,
      title,
      detail,
    })
    .returning();

  res.json({
    location: {
      id: updatedLoc.id,
      name: updatedLoc.name,
      status: updatedLoc.status,
      statusDetail: updatedLoc.statusDetail,
      currentMbps: updatedLoc.currentMbps,
      planMbps: updatedLoc.planMbps,
      uptime30d: updatedLoc.uptime30d,
      outages30d: updatedLoc.outages30d,
      backupBestCarrier: updatedLoc.backupBestCarrier,
    },
    event: {
      id: event.id,
      locationId: event.locationId,
      severity: event.severity,
      title: event.title,
      detail: event.detail,
      createdAt: event.createdAt.toISOString(),
    },
  });
});

// POST /api/inquiries
router.post("/inquiries", async (req, res) => {
  const parsed = CreateInquiryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const [created] = await db
    .insert(inquiriesTable)
    .values({
      inquiryType: data.inquiryType,
      name: data.name || null,
      company: data.company || null,
      email: data.email || null,
      interest: data.interest || null,
      role: data.role || null,
      collectionMethod: data.collectionMethod || null,
      buildingsCount: data.buildingsCount || null,
    })
    .returning();

  const friendlyMessage =
    data.inquiryType === "watch_trial"
      ? `Watch free-month trial request recorded for ${data.company || "your business"}. We will confirm device shipping details at ${data.email || "your email"}.`
      : `Thank you${data.company ? `, ${data.company}` : ""}. Your SignalScore alliance inquiry has been logged and our team will follow up shortly.`;

  res.status(201).json({
    id: created.id,
    inquiryType: created.inquiryType,
    message: friendlyMessage,
    createdAt: created.createdAt.toISOString(),
  });
});

// POST /api/ingest — Universal hardware-agnostic RF ingestion endpoint
router.post("/ingest", async (req, res) => {
  const parsed = IngestDeviceReadingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const d = parsed.data;
  const score =
    computeRowScore({
      network: d.network,
      floor: d.zoneType || d.environment,
      rsrpDbm: d.rsrpDbm,
      sinrDb: d.sinrDb,
      downloadMbps: d.downloadMbps,
    }) ?? 1;

  const scoreBand =
    score >= 80 ? "Excellent" : score >= 60 ? "Good" : score >= 40 ? "Fair" : "Poor";
  const today = new Date().toISOString().slice(0, 10);
  const deviceLabel = `${d.deviceVendor} ${d.deviceModel}`.trim();

  // Match existing site by name or create a new site
  const [existing] = await db
    .select()
    .from(buildingsTable)
    .where(sql`lower(${buildingsTable.name}) = lower(${d.siteName.trim()})`);

  const netLower = d.network.toLowerCase();
  const scorePatch: Partial<typeof buildingsTable.$inferInsert> = {};
  if (netLower.includes("private") || netLower.includes("cbrs")) {
    scorePatch.privateScore = score;
  } else if (netLower.includes("carrier a") || netLower.includes("at&t")) {
    scorePatch.carrierAScore = score;
  } else if (netLower.includes("carrier b") || netLower.includes("verizon")) {
    scorePatch.carrierBScore = score;
  } else if (netLower.includes("carrier c") || netLower.includes("t-mobile")) {
    scorePatch.carrierCScore = score;
  } else {
    scorePatch.carrierAScore = score;
  }

  let buildingId: number;
  if (existing) {
    await db
      .update(buildingsTable)
      .set({
        ...scorePatch,
        environment: d.environment,
        zoneType: d.zoneType || existing.zoneType,
        latitude: d.latitude ?? existing.latitude,
        longitude: d.longitude ?? existing.longitude,
        latestSurveyDate: today,
        latestDevice: deviceLabel,
      })
      .where(eq(buildingsTable.id, existing.id));
    buildingId = existing.id;
  } else {
    const [created] = await db
      .insert(buildingsTable)
      .values({
        name: d.siteName.trim(),
        generalDescription: `${d.environment} ${d.zoneType || "site"} fed via ${deviceLabel}`,
        city: d.city.trim(),
        buildingType: "Commercial",
        environment: d.environment,
        zoneType: d.zoneType || d.environment,
        latitude: d.latitude ?? null,
        longitude: d.longitude ?? null,
        sharedBy: `${d.deviceVendor} feed`,
        sharingLevel: "summary",
        showBuildingName: true,
        privateScore: scorePatch.privateScore ?? null,
        carrierAScore: scorePatch.carrierAScore ?? null,
        carrierBScore: scorePatch.carrierBScore ?? null,
        carrierCScore: scorePatch.carrierCScore ?? null,
        home5gMbps: null,
        latestSurveyDate: today,
        latestDevice: deviceLabel,
      })
      .returning();
    buildingId = created.id;
  }

  await db.insert(buildingSurveysTable).values({
    buildingId,
    surveyDate: today,
    device: deviceLabel,
    pointsCount: 1,
    privateScore: scorePatch.privateScore ?? score,
  });

  // Automatically flag a Private Network Opportunity when signal quality is weak (< 55)
  let opportunityCreated = false;
  let opportunityId: number | null = null;

  if (score < 55) {
    const recommendedSolution =
      d.environment === "Outdoor"
        ? "Outdoor Private 5G / CBRS Macro Fill-In"
        : d.environment === "Campus"
          ? "Hybrid Campus Private 5G / CBRS"
          : "Indoor Private 5G / Neutral Host DAS";

    const [opp] = await db
      .insert(allianceOpportunitiesTable)
      .values({
        title: d.siteName.trim(),
        city: d.city.trim(),
        environment: d.environment,
        recommendedSolution,
        summary: `Auto-flagged from ${deviceLabel}: ${d.network} scored ${score} (${scoreBand}, ${d.rsrpDbm} dBm RSRP, ${d.downloadMbps} Mbps).`,
        surveyStatus: "covered",
        buildStatus: "needed",
        manageStatus: "needed",
      })
      .returning();
    opportunityCreated = true;
    opportunityId = opp.id;
  }

  res.status(201).json({
    buildingId,
    siteName: d.siteName.trim(),
    environment: d.environment,
    computedScore: score,
    band: scoreBand,
    opportunityCreated,
    opportunityId,
    message: opportunityCreated
      ? `Ingested from ${deviceLabel} (Score ${score} — ${scoreBand}). Weak signal automatically flagged a new ${d.environment} private-network opportunity.`
      : `Ingested from ${deviceLabel} (Score ${score} — ${scoreBand}). Site record updated in repository.`,
  });
});

const PERF_BUFFER = crypto.randomBytes(4 * 1024 * 1024);

// GET /api/perf/ping — ultra-lightweight latency & jitter probe
router.get("/perf/ping", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.json({ t: Date.now() });
});

// GET /api/perf/download — non-compressible binary payload for live browser download test
router.get("/perf/download", (req, res) => {
  const requested = Number(req.query.bytes) || 2 * 1024 * 1024;
  const size = Math.max(65536, Math.min(PERF_BUFFER.length, Math.floor(requested)));
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader("Content-Length", String(size));
  res.send(PERF_BUFFER.subarray(0, size));
});

// POST /api/perf/upload — binary upload sink for live browser uplink test
router.post(
  "/perf/upload",
  express.raw({ type: "*/*", limit: "6mb" }),
  (req, res) => {
    const receivedBytes = Buffer.isBuffer(req.body)
      ? req.body.length
      : typeof req.body === "string"
        ? Buffer.byteLength(req.body)
        : 0;
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.json({ receivedBytes, serverTime: Date.now() });
  },
);

export default router;

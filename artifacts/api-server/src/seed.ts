import { db } from "@workspace/db";
import {
  buildingsTable,
  buildingSurveysTable,
  storedSurveysTable,
  allianceOpportunitiesTable,
  problemAreasTable,
  watchLocationsTable,
  watchEventsTable,
} from "@workspace/db";

async function seed() {
  const existingBuildings = await db.select().from(buildingsTable);
  if (existingBuildings.length === 0) {
    const seedBuildings = [
      {
        name: "Harbor Point Offices",
        generalDescription: "Mid-size office building",
        city: "Tacoma, WA",
        buildingType: "Commercial",
        streetAddressPrivate: "1200 Pacific Ave, Tacoma, WA 98402",
        sharedBy: null,
        sharingLevel: "summary",
        showBuildingName: true,
        privateScore: 81,
        carrierAScore: 58,
        carrierBScore: 59,
        carrierCScore: 30,
        home5gMbps: null,
        latestSurveyDate: "2026-11-18",
        latestDevice: "Xense",
        surveys: [
          { surveyDate: "2026-11-18", device: "Xense", pointsCount: 24, privateScore: 81 },
          { surveyDate: "2026-06-09", device: "Xense", pointsCount: 24, privateScore: 74 },
          { surveyDate: "2026-03-02", device: "Android phone", pointsCount: 24, privateScore: null },
        ],
      },
      {
        name: "Cedar Ridge Apartments",
        generalDescription: "Mid-size apartment building",
        city: "Boise, ID",
        buildingType: "Residential",
        streetAddressPrivate: null,
        sharedBy: "a survey company",
        sharingLevel: "summary",
        showBuildingName: false,
        privateScore: 77,
        carrierAScore: 64,
        carrierBScore: 71,
        carrierCScore: 52,
        home5gMbps: 186,
        latestSurveyDate: "2026-10-06",
        latestDevice: "Android phone",
        surveys: [
          { surveyDate: "2026-10-06", device: "Android phone", pointsCount: 96, privateScore: 77 },
          { surveyDate: "2026-04-21", device: "Android phone", pointsCount: 96, privateScore: 69 },
        ],
      },
      {
        name: "Northgate Distribution Center",
        generalDescription: "Large distribution warehouse",
        city: "Reno, NV",
        buildingType: "Commercial",
        streetAddressPrivate: null,
        sharedBy: "a managed service provider",
        sharingLevel: "full",
        showBuildingName: false,
        privateScore: 88,
        carrierAScore: 46,
        carrierBScore: 39,
        carrierCScore: 61,
        home5gMbps: null,
        latestSurveyDate: "2025-09-30",
        latestDevice: "Xense",
        surveys: [
          { surveyDate: "2025-09-30", device: "Xense", pointsCount: 140, privateScore: 88 },
          { surveyDate: "2025-05-13", device: "Other scanner", pointsCount: 60, privateScore: null },
        ],
      },
      {
        name: "Juniper Student Housing",
        generalDescription: "Mid-size student housing",
        city: "Eugene, OR",
        buildingType: "Residential",
        streetAddressPrivate: null,
        sharedBy: "a survey company",
        sharingLevel: "summary",
        showBuildingName: false,
        privateScore: null,
        carrierAScore: 55,
        carrierBScore: 48,
        carrierCScore: 67,
        home5gMbps: 94,
        latestSurveyDate: "2026-12-03",
        latestDevice: "Android phone",
        surveys: [
          { surveyDate: "2026-12-03", device: "Android phone", pointsCount: 72, privateScore: null },
        ],
      },
      {
        name: "St. Alder Medical Pavilion",
        generalDescription: "Regional medical pavilion",
        city: "Spokane, WA",
        buildingType: "Commercial",
        streetAddressPrivate: null,
        sharedBy: "a network builder",
        sharingLevel: "full",
        showBuildingName: true,
        privateScore: 84,
        carrierAScore: 42,
        carrierBScore: 51,
        carrierCScore: 37,
        home5gMbps: null,
        latestSurveyDate: "2026-08-25",
        latestDevice: "Other scanner",
        surveys: [
          { surveyDate: "2026-08-25", device: "Other scanner", pointsCount: 110, privateScore: 84 },
          { surveyDate: "2026-02-17", device: "Other scanner", pointsCount: 110, privateScore: 80 },
        ],
      },
      {
        name: "Mill Street Lofts",
        generalDescription: "Urban loft apartments",
        city: "Portland, OR",
        buildingType: "Residential",
        streetAddressPrivate: "418 NW Mill St, Portland, OR 97209",
        sharedBy: null,
        sharingLevel: "private",
        showBuildingName: true,
        privateScore: 63,
        carrierAScore: 72,
        carrierBScore: 44,
        carrierCScore: 58,
        home5gMbps: 231,
        latestSurveyDate: "2025-11-11",
        latestDevice: "Xense",
        surveys: [
          { surveyDate: "2025-11-11", device: "Xense", pointsCount: 48, privateScore: 63 },
        ],
      },
      {
        name: "Copperfield Hotel",
        generalDescription: "Downtown full-service hotel",
        city: "Sacramento, CA",
        buildingType: "Commercial",
        streetAddressPrivate: "900 Capitol Mall, Sacramento, CA 95814",
        sharedBy: null,
        sharingLevel: "summary",
        showBuildingName: true,
        privateScore: 79,
        carrierAScore: 66,
        carrierBScore: 62,
        carrierCScore: 70,
        home5gMbps: null,
        latestSurveyDate: "2026-09-15",
        latestDevice: "Xense",
        surveys: [
          { surveyDate: "2026-09-15", device: "Xense", pointsCount: 88, privateScore: 79 },
          { surveyDate: "2026-01-20", device: "Android phone", pointsCount: 40, privateScore: 71 },
        ],
      },
    ];

    for (const item of seedBuildings) {
      const { surveys, ...bData } = item;
      const [inserted] = await db.insert(buildingsTable).values(bData).returning();
      for (const s of surveys) {
        await db.insert(buildingSurveysTable).values({
          buildingId: inserted.id,
          ...s,
        });
      }
    }
    console.log("Seeded buildings & survey history.");
  }

  const existingSurveys = await db.select().from(storedSurveysTable);
  if (existingSurveys.length === 0) {
    await db.insert(storedSurveysTable).values([
      {
        buildingName: "Harbor Point Offices",
        surveyDate: "2026-11-18",
        deviceUsed: "Xense",
        streetAddressPrivate: "1200 Pacific Ave, Tacoma, WA",
        sourceFileName: "November_Xense_Survey.csv",
        extractionMethod: "columns",
        isDemo: true,
        rows: [
          { network: "Private network", floor: "", readingsCount: 120, rsrpDbm: -81, rsrpWeakest10Dbm: -94, sinrDb: 19.5, rsrqDb: -8, downloadMbps: 128, uploadMbps: 24, latencyMs: 14, coveragePct: 97, score: 94 },
          { network: "Private network", floor: "5", readingsCount: 20, rsrpDbm: -76, sinrDb: 21, downloadMbps: 142, score: 98 },
          { network: "Private network", floor: "4", readingsCount: 20, rsrpDbm: -78, sinrDb: 20, downloadMbps: 136, score: 97 },
          { network: "Private network", floor: "3", readingsCount: 20, rsrpDbm: -79, sinrDb: 19, downloadMbps: 130, score: 96 },
          { network: "Private network", floor: "2", readingsCount: 20, rsrpDbm: -88, sinrDb: 15, downloadMbps: 92, score: 82 },
          { network: "Private network", floor: "1", readingsCount: 20, rsrpDbm: -80, sinrDb: 18, downloadMbps: 124, score: 95 },
          { network: "Private network", floor: "Garage", readingsCount: 20, rsrpDbm: -93, sinrDb: 11, downloadMbps: 68, score: 64 },
          { network: "Carrier A", floor: "", readingsCount: 120, rsrpDbm: -96, rsrpWeakest10Dbm: -115, sinrDb: 10.2, rsrqDb: -11, downloadMbps: 54, uploadMbps: 11, latencyMs: 29, coveragePct: 72, score: 56 },
          { network: "Carrier A", floor: "5", readingsCount: 20, rsrpDbm: -84, sinrDb: 16, downloadMbps: 88, score: 86 },
          { network: "Carrier A", floor: "4", readingsCount: 20, rsrpDbm: -88, sinrDb: 14, downloadMbps: 78, score: 78 },
          { network: "Carrier A", floor: "3", readingsCount: 20, rsrpDbm: -92, sinrDb: 12, downloadMbps: 64, score: 68 },
          { network: "Carrier A", floor: "2", readingsCount: 20, rsrpDbm: -99, sinrDb: 8, downloadMbps: 42, score: 54 },
          { network: "Carrier A", floor: "1", readingsCount: 20, rsrpDbm: -103, sinrDb: 6, downloadMbps: 34, score: 46 },
          { network: "Carrier A", floor: "Garage", readingsCount: 20, rsrpDbm: -118, sinrDb: 1, downloadMbps: 6, score: 15 },
          { network: "Carrier B", floor: "", readingsCount: 120, rsrpDbm: -97, rsrpWeakest10Dbm: -111, sinrDb: 9.8, rsrqDb: -10, downloadMbps: 59, uploadMbps: 14, latencyMs: 26, coveragePct: 78, score: 59 },
          { network: "Carrier B", floor: "5", readingsCount: 20, rsrpDbm: -93, sinrDb: 11, downloadMbps: 66, score: 67 },
          { network: "Carrier B", floor: "4", readingsCount: 20, rsrpDbm: -92, sinrDb: 12, downloadMbps: 70, score: 70 },
          { network: "Carrier B", floor: "3", readingsCount: 20, rsrpDbm: -94, sinrDb: 11, downloadMbps: 62, score: 66 },
          { network: "Carrier B", floor: "2", readingsCount: 20, rsrpDbm: -97, sinrDb: 9, downloadMbps: 58, score: 62 },
          { network: "Carrier B", floor: "1", readingsCount: 20, rsrpDbm: -99, sinrDb: 8, downloadMbps: 51, score: 57 },
          { network: "Carrier B", floor: "Garage", readingsCount: 20, rsrpDbm: -110, sinrDb: 4, downloadMbps: 22, score: 32 },
        ],
      },
      {
        buildingName: "Cedar Ridge Apartments",
        surveyDate: "2026-10-06",
        deviceUsed: "Android phones (3-carrier kit)",
        streetAddressPrivate: null,
        sourceFileName: "Apartment_Survey_Report.pdf",
        extractionMethod: "text",
        isDemo: true,
        rows: [
          { network: "Carrier A", floor: "", readingsCount: 48, rsrpDbm: -88, sinrDb: 14, downloadMbps: 96, coveragePct: 93, score: 82 },
          { network: "Carrier A", floor: "3", readingsCount: 16, rsrpDbm: -84, sinrDb: 17, downloadMbps: 112, score: 91 },
          { network: "Carrier A", floor: "Basement", readingsCount: 16, rsrpDbm: -113, sinrDb: 1, downloadMbps: 9, score: 11 },
          { network: "Carrier B", floor: "", readingsCount: 48, rsrpDbm: -97, sinrDb: 8, downloadMbps: 38, coveragePct: 71, score: 46 },
          { network: "Carrier B", floor: "3", readingsCount: 16, rsrpDbm: -91, sinrDb: 11, downloadMbps: 54, score: 62 },
          { network: "Carrier B", floor: "Basement", readingsCount: 16, rsrpDbm: -118, sinrDb: -2, downloadMbps: 4, score: 3 },
        ],
      },
    ]);
    console.log("Seeded stored portal surveys.");
  }

  const existingOpps = await db.select().from(allianceOpportunitiesTable);
  if (existingOpps.length === 0) {
    await db.insert(allianceOpportunitiesTable).values([
      {
        title: "Mid-size student housing",
        city: "Central Eugene, OR",
        summary: "No private network yet, and Carrier B scores 48 across residential floors.",
        surveyStatus: "covered",
        buildStatus: "needed",
        manageStatus: "needed",
      },
      {
        title: "Large distribution warehouse",
        city: "North Reno, NV",
        summary: "Two carriers score under 50, and the last Xense survey is over 12 months old.",
        surveyStatus: "needed",
        buildStatus: "covered",
        manageStatus: "covered",
      },
      {
        title: "Mill Street Lofts",
        city: "Portland, OR",
        summary: "Private network scores 63 with weak lower-level rooms; annual recertification is due.",
        surveyStatus: "needed",
        buildStatus: "needed",
        manageStatus: "covered",
      },
      {
        title: "Copperfield Hotel",
        city: "Sacramento, CA",
        summary: "Private network is built and acceptance-tested at 79. Owner wants a local MSP to operate it.",
        surveyStatus: "covered",
        buildStatus: "covered",
        manageStatus: "needed",
      },
    ]);
    console.log("Seeded alliance opportunities.");
  }

  const existingAreas = await db.select().from(problemAreasTable);
  if (existingAreas.length === 0) {
    await db.insert(problemAreasTable).values([
      {
        areaName: "Downtown Tacoma, WA",
        reportCount: 23,
        summary: "Mostly offices. Dropped calls and indoor dead zones on Carrier C.",
        status: "Survey needed",
      },
      {
        areaName: "Central Eugene, OR",
        reportCount: 14,
        summary: "Mostly homes & student apartments. Slow data and 5G gateway stalls on Carrier B.",
        status: "Survey booked",
      },
      {
        areaName: "North Reno, NV",
        reportCount: 9,
        summary: "Mostly businesses & warehouses. No indoor signal on two major carriers.",
        status: "Confirmed by a survey",
      },
    ]);
    console.log("Seeded problem areas.");
  }

  const existingWatch = await db.select().from(watchLocationsTable);
  if (existingWatch.length === 0) {
    const insertedLocs = await db
      .insert(watchLocationsTable)
      .values([
        {
          name: "Main Street Dental · Front Office",
          status: "ok",
          statusDetail: "Online · 228 Mbps",
          currentMbps: 228,
          planMbps: 300,
          uptime30d: 99.4,
          outages30d: 4,
          backupBestCarrier: "Carrier A (Strong · −82 dBm)",
        },
        {
          name: "Main Street Dental · Operatories",
          status: "warn",
          statusDetail: "Wi-Fi weak · 41 Mbps (ISP OK)",
          currentMbps: 41,
          planMbps: 300,
          uptime30d: 99.1,
          outages30d: 2,
          backupBestCarrier: "Carrier A (Strong · −86 dBm)",
        },
        {
          name: "Oak Ave Satellite Office",
          status: "ok",
          statusDetail: "Online · 187 Mbps",
          currentMbps: 187,
          planMbps: 250,
          uptime30d: 99.8,
          outages30d: 1,
          backupBestCarrier: "Carrier B (Good · −89 dBm)",
        },
      ])
      .returning();

    await db.insert(watchEventsTable).values([
      {
        locationId: insertedLocs[0].id,
        severity: "down",
        title: "Internet down for 18 minutes",
        detail: "Today, 7:42 AM · Card reader offline. SMS sent over cellular backup.",
      },
      {
        locationId: insertedLocs[0].id,
        severity: "warn",
        title: "Speed below 50% of plan for 3 hours",
        detail: "Yesterday, 11:00 AM – 2:00 PM · Lunch-hour ISP congestion (134 Mbps avg).",
      },
      {
        locationId: insertedLocs[0].id,
        severity: "down",
        title: "Internet down for 1 hour 12 minutes",
        detail: "Dec 16 · Provider outage in downtown Tacoma. Logged for credit claim.",
      },
      {
        locationId: insertedLocs[2].id,
        severity: "info",
        title: "Monthly uptime & speed report ready",
        detail: "Dec 1 · Uptime 99.8%, average 194 Mbps across 8,640 five-minute checks.",
      },
    ]);
    console.log("Seeded Watch locations and events.");
  }

  console.log("Seed complete.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });

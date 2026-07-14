import bcrypt from "bcryptjs";
import db from "../src/lib/db";

async function main() {
  console.log("Starting database seeding...");

  // 1. Clean existing records
  await db.session.deleteMany();
  await db.photo.deleteMany();
  await db.memorial.deleteMany();
  await db.cemetery.deleteMany();
  await db.user.deleteMany();

  console.log("Cleaned existing database records.");

  // 2. Hash default passwords
  const passwordHash = await bcrypt.hash("password123", 10);

  // 3. Create Users
  const admin = await db.user.create({
    data: {
      username: "admin",
      passwordHash,
      name: "Legion Admin",
      role: "ADMIN",
    },
  });

  const editor = await db.user.create({
    data: {
      username: "editor",
      passwordHash,
      name: "Cemetery Editor",
      role: "EDITOR",
    },
  });

  console.log(`Created Users:\n - Admin: ${admin.username} (role: ${admin.role})\n - Editor: ${editor.username} (role: ${editor.role})`);

  // 4. Create Cemeteries & Memorials & Graves
  const cemetery1 = await db.cemetery.create({
    data: {
      name: "Oakridge Veterans Cemetery",
      address: "1420 Veterans Memorial Blvd, Oakridge, IL",
      gpsCoordinates: "41.8781, -87.6298",
      description: "Established in 1919 by American Legion Post 412, this historic cemetery is the final resting place of over 1,200 veterans from WWI, WWII, Korea, and Vietnam. It features beautiful old oak trees and a dedicated monument section.",
      contactInfo: "Post 412 Commander - (555) 123-4567, email: oakridge@legion412.org",
      operatingHours: "Sunrise to Sunset",
      status: "ACTIVE",
      plotMapUrl: "/sample-map.png",
    },
  });

  await db.memorial.create({
    data: {
      cemeteryId: cemetery1.id,
      name: "Post 412 Honor Wall",
      locationWithinCemetery: "Central Circle Garden",
      description: "A polished black granite wall honoring local service members from the Oakridge area.",
      historicalNotes: "Dedicated on Memorial Day 1974. Expanded in 2002 to add Gulf War veterans.",
      type: "MEMORIAL",
    },
  });

  await db.memorial.create({
    data: {
      cemeteryId: cemetery1.id,
      name: "WWI Veterans Memorial Plaza",
      locationWithinCemetery: "Section A, West Side",
      description: "Bronze plaque and flagpole honoring World War I veterans from the county.",
      historicalNotes: "Erected in 1925, fully restored in 2012 by a local Boy Scout Eagle Scout project.",
      type: "MEMORIAL",
    },
  });

  // Add some Veteran Graves for Cemetery 1
  await db.memorial.create({
    data: {
      cemeteryId: cemetery1.id,
      name: "Sgt. John J. Miller",
      locationWithinCemetery: "Section B, Row 3, Plot 14",
      description: "Distinguished Service Cross recipient for valor during WWII.",
      historicalNotes: "Fought in the European Theater, 101st Airborne Division. Participated in the D-Day landings.",
      type: "GRAVE",
      birthDate: "1918-04-12",
      deathDate: "1944-06-06",
      militaryBranch: "US Army",
      militaryRank: "Sergeant",
      mapX: 25.5,
      mapY: 40.0,
      findAGraveUrl: "https://www.findagrave.com/memorial/54321/john-j-miller",
    },
  });

  await db.memorial.create({
    data: {
      cemeteryId: cemetery1.id,
      name: "Lt. Commander Robert Taft",
      locationWithinCemetery: "Section C, Row 1, Plot 5",
      description: "Navy pilot during the Korean War, awarded the Distinguished Flying Cross.",
      historicalNotes: "Flew over 50 combat missions. Local post commander from 1968 to 1972.",
      type: "GRAVE",
      birthDate: "1927-09-30",
      deathDate: "1995-11-14",
      militaryBranch: "US Navy",
      militaryRank: "Lieutenant Commander",
      mapX: 65.0,
      mapY: 22.5,
      findAGraveUrl: "https://www.findagrave.com/memorial/98765/robert-taft",
    },
  });

  const cemetery2 = await db.cemetery.create({
    data: {
      name: "Maple Valley Legion Cemetery",
      address: "800 Maple St, Maple Valley, MI",
      gpsCoordinates: "42.3314, -83.0458",
      description: "A peaceful local graveyard maintained by Maple Valley American Legion Post 88. Dedicated to honoring local veterans and their families.",
      contactInfo: "Post 88 Adjutant - (555) 987-6543, email: contact@legionpost88.org",
      operatingHours: "8:00 AM - 6:00 PM Daily",
      status: "ACTIVE",
    },
  });

  await db.memorial.create({
    data: {
      cemeteryId: cemetery2.id,
      name: "WWII Eternal Flame Memorial",
      locationWithinCemetery: "Near main entrance",
      description: "An eternal flame monument dedicated to the brave local veterans of World War II.",
      historicalNotes: "Lit on Veterans Day 1948 by Post 88 charter members. Gas infrastructure upgraded in 1995.",
      type: "MEMORIAL",
    },
  });

  await db.memorial.create({
    data: {
      cemeteryId: cemetery2.id,
      name: "Pfc. Alice M. Henderson",
      locationWithinCemetery: "Section D, Row 2, Plot 8",
      description: "Served as a nurse in the Women's Army Corps during WWII.",
      historicalNotes: "Stationed in England and France. Life-long Maple Valley resident and volunteer.",
      type: "GRAVE",
      birthDate: "1921-02-15",
      deathDate: "2015-08-03",
      militaryBranch: "US Army (WAC)",
      militaryRank: "Private First Class",
      mapX: 45.0,
      mapY: 75.0,
      findAGraveUrl: "https://www.findagrave.com/memorial/13579/alice-m-henderson",
    },
  });

  // Create an inactive cemetery for testing filtering
  await db.cemetery.create({
    data: {
      name: "Old Pioneer Burial Ground",
      address: "Country Road 5, Willow Creek, IA",
      gpsCoordinates: "43.0000, -93.5000",
      description: "An old historic burial ground holding several Civil War veterans. Currently inactive and closed to new burials, but maintained for historical remembrance.",
      contactInfo: "County Historical Society - (555) 444-1122",
      operatingHours: "By appointment only",
      status: "INACTIVE",
    },
  });

  console.log("Created cemeteries, memorials, and veteran graves.");
  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error during seeding:", e);
    process.exit(1);
  });

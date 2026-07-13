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

  // 4. Create Cemeteries & Memorials
  const cemetery1 = await db.cemetery.create({
    data: {
      name: "Oakridge Veterans Cemetery",
      address: "1420 Veterans Memorial Blvd, Oakridge, IL",
      gpsCoordinates: "41.8781, -87.6298",
      description: "Established in 1919 by American Legion Post 412, this historic cemetery is the final resting place of over 1,200 veterans from WWI, WWII, Korea, and Vietnam. It features beautiful old oak trees and a dedicated monument section.",
      contactInfo: "Post 412 Commander - (555) 123-4567, email: oakridge@legion412.org",
      operatingHours: "Sunrise to Sunset",
      status: "ACTIVE",
    },
  });

  await db.memorial.create({
    data: {
      cemeteryId: cemetery1.id,
      name: "Post 412 Honor Wall",
      locationWithinCemetery: "Central Circle Garden",
      description: "A polished black granite wall honoring local service members from the Oakridge area.",
      historicalNotes: "Dedicated on Memorial Day 1974. Expanded in 2002 to add Gulf War veterans.",
    },
  });

  await db.memorial.create({
    data: {
      cemeteryId: cemetery1.id,
      name: "WWI Veterans Memorial Plaza",
      locationWithinCemetery: "Section A, West Side",
      description: "Bronze plaque and flagpole honoring World War I veterans from the county.",
      historicalNotes: "Erected in 1925, fully restored in 2012 by a local Boy Scout Eagle Scout project.",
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

  console.log("Created 3 cemeteries and 3 associated memorials.");
  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error during seeding:", e);
    process.exit(1);
  });

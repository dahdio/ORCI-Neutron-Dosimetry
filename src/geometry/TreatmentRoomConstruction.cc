#include "geometry/TreatmentRoomConstruction.hh"
#include "geometry/Materials.hh"
#include "scoring/RoomScorer.hh"

#include "G4Box.hh"
#include "G4LogicalVolume.hh"
#include "G4Orb.hh"
#include "G4PVPlacement.hh"
#include "G4SystemOfUnits.hh"
#include "G4VisAttributes.hh"

#include <cmath>

namespace orci {

G4VPhysicalVolume* TreatmentRoomConstruction::Construct(
    G4double concreteHFraction,
    const G4String& phantomMode,
    std::vector<G4LogicalVolume*>& outSphereLVs,
    std::vector<G4LogicalVolume*>& outScatterLVs,
    std::vector<G4double>& outSphereVolumesCm3,
    std::unordered_map<const G4LogicalVolume*, int>& outOrganLVToIndex,
    std::array<G4double, kNumOrgans>& outOrganMassesKg) {
    outSphereLVs.clear();
    outScatterLVs.clear();
    outSphereVolumesCm3.clear();
    outOrganLVToIndex.clear();
    outOrganMassesKg.fill(0.0);

    auto* mats = Materials::Instance();
    auto* airMat      = mats->GetMaterial("G4_AIR");
    auto* concreteMat = mats->ConcreteTS(concreteHFraction);
    auto* bpeMat      = mats->BoratedPolyethyleneTS();
    auto* pbMat       = mats->GetMaterial("G4_Pb");
    auto* waterMat    = mats->WaterTS();
    auto* softMat     = mats->SoftTissueTS();
    auto* lungMat     = mats->LungTS();
    auto* boneMat     = mats->BoneTS();
    auto* couchMat    = mats->GetMaterial("G4_POLYETHYLENE");

    const G4bool checkOverlaps = true;

    // -------------------------------------------------------------------------
    // World Volume: 18 m x 14 m x 10 m air envelope surrounding the ORCI bunker
    // Origin (0, 0, 0) = Treatment Isocentre (129.5 cm above finished floor)
    // -------------------------------------------------------------------------
    auto* worldSolid = new G4Box("World", 900.0 * cm, 700.0 * cm, 500.0 * cm);
    auto* worldLV    = new G4LogicalVolume(worldSolid, airMat, "World");
    auto* worldPV    = new G4PVPlacement(
        nullptr, G4ThreeVector(), worldLV, "World", nullptr, false, 0, checkOverlaps);
    worldLV->SetVisAttributes(new G4VisAttributes(false));

    // Helper lambda for placing axis-aligned concrete/shielding boxes cleanly by [min, max] cm
    auto placeBox = [&](const G4String& name,
                        G4Material* mat,
                        G4double xMin, G4double xMax,
                        G4double yMin, G4double yMax,
                        G4double zMin, G4double zMax,
                        const G4Colour& colour,
                        G4bool isScatterer) -> G4LogicalVolume* {
        const G4double hx = 0.5 * (xMax - xMin) * cm;
        const G4double hy = 0.5 * (yMax - yMin) * cm;
        const G4double hz = 0.5 * (zMax - zMin) * cm;
        const G4double cx = 0.5 * (xMin + xMax) * cm;
        const G4double cy = 0.5 * (yMin + yMax) * cm;
        const G4double cz = 0.5 * (zMin + zMax) * cm;

        auto* solid = new G4Box(name, hx, hy, hz);
        auto* lv    = new G4LogicalVolume(solid, mat, name);
        new G4PVPlacement(nullptr, G4ThreeVector(cx, cy, cz),
                          lv, name, worldLV, false, 0, checkOverlaps);

        auto* vis = new G4VisAttributes(colour);
        vis->SetForceSolid(true);
        lv->SetVisAttributes(vis);

        if (isScatterer) {
            outScatterLVs.push_back(lv);
        }
        return lv;
    };

    const G4Colour concreteCol(0.68, 0.70, 0.72, 0.35);
    const G4Colour bpeCol(0.15, 0.75, 0.45, 0.85);
    const G4Colour pbCol(0.35, 0.38, 0.45, 0.90);
    const G4Colour couchCol(0.25, 0.25, 0.28, 0.85);
    const G4Colour phantomCol(0.15, 0.55, 0.95, 0.75);

    // -------------------------------------------------------------------------
    // 1. Concrete Floor Slab (80 cm thick) & Primary Ceiling Slab (190 cm thick)
    //    Vault clear height: z in [-129.5, +170.5] cm (3.0 m)
    // -------------------------------------------------------------------------
    placeBox("FloorSlab",   concreteMat, -780.0, +570.0, -430.0, +430.0, -209.5, -129.5, concreteCol, true);
    placeBox("CeilingSlab", concreteMat, -780.0, +570.0, -430.0, +430.0, +170.5, +360.5, concreteCol, true);

    // -------------------------------------------------------------------------
    // 2. Concrete Vault & Single-Bend L-Maze Walls (z in [-129.5, +170.5] cm)
    //    Main Vault interior : x in [-350, +350] (7.0 m), y in [-310, +310] (6.2 m)
    //    Inner Maze Opening  : x in [-460, -350], y in [+110, +310] (2.0 m wide)
    //    Maze Corridor       : x in [-660, -460] (2.0 m wide), y in [-310, +310] (6.2 m long)
    // -------------------------------------------------------------------------
    placeBox("EastPrimaryWall",   concreteMat, +350.0, +570.0, -430.0, +430.0, -129.5, +170.5, concreteCol, true);
    placeBox("WestOuterMazeWall", concreteMat, -780.0, -660.0, -430.0, +430.0, -129.5, +170.5, concreteCol, true);
    placeBox("NorthWall",         concreteMat, -660.0, +350.0, +310.0, +430.0, -129.5, +170.5, concreteCol, true);
    placeBox("SouthVaultWall",    concreteMat, -460.0, +350.0, -430.0, -310.0, -129.5, +170.5, concreteCol, true);
    placeBox("InnerMazeWall",     concreteMat, -460.0, -350.0, -310.0, +110.0, -129.5, +170.5, concreteCol, true);

    // -------------------------------------------------------------------------
    // 3. Shielded Maze Entrance Door: 6 cm Borated PE (5% B) + 3 cm Lead (Pb)
    //    Spans outer maze entrance x in [-660, -460] cm at y = -310..-319 cm
    // -------------------------------------------------------------------------
    placeBox("MazeDoor_BPE", bpeMat, -660.0, -460.0, -316.0, -310.0, -129.5, +170.5, bpeCol, true);
    placeBox("MazeDoor_Pb",  pbMat,  -660.0, -460.0, -319.0, -316.0, -129.5, +170.5, pbCol,  true);

    // -------------------------------------------------------------------------
    // 4. Treatment Couch & Patient Phantom Mode (anthro | slab | room_only)
    //    Organ indices: 0=Tumour, 1=Lungs, 2=Skeleton/Spine, 3=Torso, 4=Head/Brain, 5=Pelvis/Legs
    // -------------------------------------------------------------------------
    placeBox("TreatmentCouch", couchMat, -25.0, +25.0, -130.0, +70.0, -20.5, -15.5, couchCol, true);

    if (phantomMode == "anthro") {
        const G4Colour tissueCol(0.92, 0.72, 0.60, 0.55);
        const G4Colour lungCol(0.35, 0.72, 0.95, 0.75);
        const G4Colour boneCol(0.95, 0.94, 0.88, 0.90);
        const G4Colour tumourCol(0.95, 0.18, 0.25, 0.95);

        // Torso mother volume: x in [-18,+18], y in [-40,+20], z in [-15.4,+4.6] (clears couch by 1 mm)
        auto* torsoLV = placeBox("Phantom_Torso_SoftTissue", softMat,
                                 -18.0, +18.0, -40.0, +20.0, -15.4, +4.6, tissueCol, true);
        outOrganLVToIndex[torsoLV] = 3;

        // Helper to place internal organs inside torso mother volume (center at (0, -10, -5.4) cm)
        auto placeTorsoChild = [&](const G4String& name, G4Material* mat,
                                   G4double lx, G4double ly, G4double lz,
                                   G4double hx, G4double hy, G4double hz,
                                   const G4Colour& col, int organIdx) -> G4LogicalVolume* {
            auto* sol = new G4Box(name, hx * cm, hy * cm, hz * cm);
            auto* lv  = new G4LogicalVolume(sol, mat, name);
            new G4PVPlacement(nullptr, G4ThreeVector(lx * cm, ly * cm, lz * cm),
                              lv, name, torsoLV, false, 0, checkOverlaps);
            auto* vis = new G4VisAttributes(col);
            vis->SetForceSolid(true);
            lv->SetVisAttributes(vis);
            outScatterLVs.push_back(lv);
            outOrganLVToIndex[lv] = organIdx;
            outOrganMassesKg[organIdx] += lv->GetMass(false, false) / kg;
            return lv;
        };

        // Lungs (left & right inside upper torso, local y = +14 -> world y in [-6, +14], z in [-10.4, +1.6])
        placeTorsoChild("Phantom_Lung_Left",  lungMat, +9.5, +14.0, +1.0, 5.0, 10.0, 6.0, lungCol, 1);
        placeTorsoChild("Phantom_Lung_Right", lungMat, -9.5, +14.0, +1.0, 5.0, 10.0, 6.0, lungCol, 1);

        // Cortical Bone Spine along posterior torso (world z in [-14.4, -10.4])
        placeTorsoChild("Phantom_Spine_Bone", boneMat, 0.0, 0.0, -7.0, 3.0, 28.0, 2.0, boneCol, 2);

        // Target Tumour Volume (R = 3 cm sphere centered right at Isocentre (0, 0, 0) -> local (0, +10, +5.4))
        auto* tumourSol = new G4Orb("Phantom_Tumour_Target", 3.0 * cm);
        auto* tumourLV  = new G4LogicalVolume(tumourSol, softMat, "Phantom_Tumour_Target");
        new G4PVPlacement(nullptr, G4ThreeVector(0.0, +10.0 * cm, +5.4 * cm),
                          tumourLV, "Phantom_Tumour_Target", torsoLV, false, 0, checkOverlaps);
        auto* tVis = new G4VisAttributes(tumourCol);
        tVis->SetForceSolid(true);
        tumourLV->SetVisAttributes(tVis);
        outScatterLVs.push_back(tumourLV);
        outOrganLVToIndex[tumourLV] = 0;
        outOrganMassesKg[0] += tumourLV->GetMass(false, false) / kg;

        // Net torso soft-tissue mass (subtract displaced internal organ volumes)
        const G4double displacedVolCm3 = 2.0 * (10.0 * 20.0 * 12.0) + (6.0 * 56.0 * 4.0)
                                       + (4.0 / 3.0) * 3.14159265358979323846 * 27.0;
        const G4double netTorsoVolCm3 = (36.0 * 60.0 * 20.0) - displacedVolCm3;
        outOrganMassesKg[3] += (netTorsoVolCm3 * 1.040) / 1000.0;

        // Neck & Head / Brain (north of torso, y > +20.2 cm)
        auto* neckLV = placeBox("Phantom_Neck", softMat, -5.5, +5.5, +20.2, +28.2, -13.4, -3.4, tissueCol, true);
        outOrganLVToIndex[neckLV] = 3;
        outOrganMassesKg[3] += neckLV->GetMass(false, false) / kg;

        auto* headLV = placeBox("Phantom_Head_Brain", softMat, -8.0, +8.0, +28.4, +48.4, -15.4, +2.6, tissueCol, true);
        outOrganLVToIndex[headLV] = 4;
        outOrganMassesKg[4] += headLV->GetMass(false, false) / kg;

        // Pelvis & Legs (south of torso, y < -40.2 cm)
        auto* pelvisLV = placeBox("Phantom_Pelvis", softMat, -17.0, +17.0, -62.2, -40.2, -15.4, +2.6, tissueCol, true);
        auto* legLLV   = placeBox("Phantom_Leg_L",  softMat, +2.5,  +13.5, -126.0, -62.4, -15.4, -1.4, tissueCol, true);
        auto* legRLV   = placeBox("Phantom_Leg_R",  softMat, -13.5, -2.5,  -126.0, -62.4, -15.4, -1.4, tissueCol, true);
        outOrganLVToIndex[pelvisLV] = 5;
        outOrganLVToIndex[legLLV]   = 5;
        outOrganLVToIndex[legRLV]   = 5;
        outOrganMassesKg[5] += (pelvisLV->GetMass(false, false) + legLLV->GetMass(false, false) + legRLV->GetMass(false, false)) / kg;
    } else if (phantomMode == "slab") {
        auto* slabLV = placeBox("PatientPhantom", waterMat, -15.0, +15.0, -15.0, +15.0, -15.0, 0.0, phantomCol, true);
        outOrganLVToIndex[slabLV] = 3;
        outOrganMassesKg[3] = slabLV->GetMass(false, false) / kg;
    }
    // Note: phantomMode == "room_only" intentionally omits the patient phantom so P01-P11
    // spatial dosimetry is scored independently of patient scattering.

    // -------------------------------------------------------------------------
    // 5. Virtual Air Scoring Spheres P01-P11 (per-position physically sized radii)
    // -------------------------------------------------------------------------
    const auto& positions = RoomScorer::Positions();
    auto* sphereVis = new G4VisAttributes(G4Colour(1.0, 0.85, 0.10, 0.85));
    sphereVis->SetForceWireframe(true);

    for (std::size_t i = 0; i < positions.size(); ++i) {
        const auto& p = positions[i];
        const G4double r_cm = p.radius_cm;
        const G4double vol_cm3 = (4.0 / 3.0) * 3.14159265358979323846 * r_cm * r_cm * r_cm;
        const G4String name = "ScoreSphere_" + p.id;
        auto* orb = new G4Orb(name, r_cm * cm);
        auto* lv  = new G4LogicalVolume(orb, airMat, name);
        lv->SetVisAttributes(sphereVis);
        new G4PVPlacement(
            nullptr,
            G4ThreeVector(p.x_cm * cm, p.y_cm * cm, p.z_cm * cm),
            lv, name, worldLV, false, static_cast<G4int>(i), checkOverlaps);
        outSphereLVs.push_back(lv);
        outSphereVolumesCm3.push_back(vol_cm3);
    }

    return worldPV;
}

} // namespace orci

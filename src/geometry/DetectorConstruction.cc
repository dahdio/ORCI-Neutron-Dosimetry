#include "geometry/DetectorConstruction.hh"
#include "geometry/Materials.hh"
#include "geometry/TreatmentRoomConstruction.hh"
#include "physics/PhotoNuclearBiasingOperator.hh"
#include "physics/PhysicsList.hh"

#include "G4Box.hh"
#include "G4Cons.hh"
#include "G4GenericMessenger.hh"
#include "G4LogicalVolume.hh"
#include "G4PVPlacement.hh"
#include "G4Region.hh"
#include "G4Sphere.hh"
#include "G4SystemOfUnits.hh"
#include "G4Tubs.hh"
#include "G4VisAttributes.hh"

namespace orci {

DetectorConstruction::DetectorConstruction() {
    DefineCommands();
}

DetectorConstruction::~DetectorConstruction() = default;

void DetectorConstruction::DefineCommands() {
    fMessenger = std::make_unique<G4GenericMessenger>(
        this, "/orci/geometry/", "ORCI geometry mode and parameter controls");

    auto& modeCmd = fMessenger->DeclareMethod(
        "mode", &DetectorConstruction::SetGeometryMode,
        "Select simulation geometry: 'head' (Stage A LINAC) or 'room' (Stage B ORCI bunker).");
    modeCmd.SetStates(G4State_PreInit);

    auto& fieldCmd = fMessenger->DeclareMethod(
        "fieldSizeCm", &DetectorConstruction::SetFieldSizeCm,
        "Square photon field side length at 100 cm SAD in cm (head mode).");
    fieldCmd.SetParameterName("sizeCm", false);
    fieldCmd.SetRange("sizeCm >= 0.0 && sizeCm <= 40.0");
    fieldCmd.SetStates(G4State_PreInit);

    auto& hFracCmd = fMessenger->DeclareMethod(
        "concreteHFraction", &DetectorConstruction::SetConcreteHFraction,
        "Concrete bound-water hydrogen mass fraction (default 0.010 = 1.0 wt% H).");
    hFracCmd.SetParameterName("fraction", false);
    hFracCmd.SetRange("fraction >= 0.001 && fraction <= 0.050");
    hFracCmd.SetStates(G4State_PreInit);

    auto& phCmd = fMessenger->DeclareMethod(
        "phantomMode", &DetectorConstruction::SetPhantomMode,
        "Patient phantom geometry in room mode: 'anthro' (human multi-organ), 'slab', or 'room_only'.");
    phCmd.SetStates(G4State_PreInit);
}

G4VPhysicalVolume* DetectorConstruction::Construct() {
    fSphereLVToIndex.clear();
    fOrganLVToIndex.clear();
    fRoomScatterLVs.clear();
    fBiasedHeadVolumes.clear();
    fOrganMassesKg.fill(0.0);

    if (IsRoomMode()) {
        TreatmentRoomConstruction roomBuilder;
        std::vector<G4LogicalVolume*> sphereLVs;
        std::vector<G4LogicalVolume*> scatterLVs;
        auto* worldPV = roomBuilder.Construct(
            fConcreteHFraction, fPhantomMode, sphereLVs, scatterLVs,
            fSphereVolumesCm3, fOrganLVToIndex, fOrganMassesKg);

        for (std::size_t i = 0; i < sphereLVs.size(); ++i) {
            fSphereLVToIndex[sphereLVs[i]] = static_cast<int>(i);
        }
        for (auto* lv : scatterLVs) {
            fRoomScatterLVs.insert(lv);
        }
        return worldPV;
    }

    return ConstructLinacHead();
}

G4VPhysicalVolume* DetectorConstruction::ConstructLinacHead() {
    auto* mats = Materials::Instance();

    auto* airMat    = mats->GetMaterial("G4_AIR");
    auto* wMat      = mats->GetMaterial("G4_W");
    auto* cuMat     = mats->GetMaterial("G4_Cu");
    auto* pbMat     = mats->GetMaterial("G4_Pb");
    auto* kaptonMat = mats->GetMaterial("G4_KAPTON");
    auto* waterMat  = mats->WaterTS();

    const G4bool checkOverlaps = true;

    auto* worldSolid = new G4Box("World", 150.0 * cm, 150.0 * cm, 150.0 * cm);
    auto* worldLV    = new G4LogicalVolume(worldSolid, airMat, "World");
    auto* worldPV    = new G4PVPlacement(
        nullptr, G4ThreeVector(), worldLV, "World", nullptr, false, 0, checkOverlaps);
    worldLV->SetVisAttributes(new G4VisAttributes(false));

    auto* headRegion = new G4Region("LinacHeadRegion");

    // 1. Bremsstrahlung Target: W (0.0889 cm) + Cu backing (0.1575 cm), upstream face z = +100 cm
    const G4double targetR    = 0.60 * cm;
    const G4double targetWHz  = 0.5 * 0.0889 * cm;
    const G4double targetCuHz = 0.5 * 0.1575 * cm;

    auto* targetWSolid = new G4Tubs("Target_W", 0.0, targetR, targetWHz, 0.0, 360.0 * deg);
    auto* targetWLV    = new G4LogicalVolume(targetWSolid, wMat, "Target_W");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 100.0 * cm - targetWHz),
                      targetWLV, "Target_W", worldLV, false, 0, checkOverlaps);
    headRegion->AddRootLogicalVolume(targetWLV);

    auto* targetCuSolid = new G4Tubs("Target_Cu", 0.0, targetR, targetCuHz, 0.0, 360.0 * deg);
    auto* targetCuLV    = new G4LogicalVolume(targetCuSolid, cuMat, "Target_Cu");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 100.0 * cm - 2.0 * targetWHz - targetCuHz),
                      targetCuLV, "Target_Cu", worldLV, false, 0, checkOverlaps);
    headRegion->AddRootLogicalVolume(targetCuLV);

    // 2. Primary Collimator: Tungsten conical aperture (z in [93.5, 99.5] cm)
    auto* primColSolid = new G4Cons(
        "PrimaryCollimator_W", 1.65 * cm, 4.50 * cm, 0.35 * cm, 4.50 * cm, 3.00 * cm, 0.0, 360.0 * deg);
    auto* primColLV = new G4LogicalVolume(primColSolid, wMat, "PrimaryCollimator_W");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 96.5 * cm),
                      primColLV, "PrimaryCollimator_W", worldLV, false, 0, checkOverlaps);
    headRegion->AddRootLogicalVolume(primColLV);

    // 3. Flattening Filter: Copper cone (z in [89.8, 92.0] cm)
    auto* ffSolid = new G4Cons(
        "FlatteningFilter_Cu", 0.0, 2.80 * cm, 0.0, 0.10 * cm, 1.10 * cm, 0.0, 360.0 * deg);
    auto* ffLV = new G4LogicalVolume(ffSolid, cuMat, "FlatteningFilter_Cu");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 90.9 * cm),
                      ffLV, "FlatteningFilter_Cu", worldLV, false, 0, checkOverlaps);
    headRegion->AddRootLogicalVolume(ffLV);

    // 4. Monitor Ion Chamber (z in [88.1, 88.5] cm)
    auto* monSolid = new G4Tubs("MonitorChamber", 0.0, 4.5 * cm, 0.20 * cm, 0.0, 360.0 * deg);
    auto* monLV    = new G4LogicalVolume(monSolid, kaptonMat, "MonitorChamber");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 88.3 * cm),
                      monLV, "MonitorChamber", worldLV, false, 0, checkOverlaps);

    // 5. Secondary Jaws (Upper Y & Lower X) scaled dynamically to fFieldSizeCm at 100 cm SAD
    const G4double jawThickHz = 3.9 * cm;
    const G4double jawWidthH  = 5.0 * cm;
    const G4double jawLenH    = 11.0 * cm;
    const G4double halfField  = 0.5 * fFieldSizeCm * cm;

    // Minimum 0.05 cm gap when fieldSizeCm == 0 to avoid touching-face overlap warnings
    const G4double yOpenHalf = std::max(0.05 * cm, halfField * (17.9 / 100.0));
    auto* jawYSolid = new G4Box("Jaw_Y", jawLenH, jawWidthH, jawThickHz);
    auto* jawYLV    = new G4LogicalVolume(jawYSolid, wMat, "Jaw_Y");
    new G4PVPlacement(nullptr, G4ThreeVector(0., +(yOpenHalf + jawWidthH), 82.1 * cm),
                      jawYLV, "Jaw_Y1", worldLV, false, 0, checkOverlaps);
    new G4PVPlacement(nullptr, G4ThreeVector(0., -(yOpenHalf + jawWidthH), 82.1 * cm),
                      jawYLV, "Jaw_Y2", worldLV, false, 1, checkOverlaps);
    headRegion->AddRootLogicalVolume(jawYLV);

    const G4double xOpenHalf = std::max(0.05 * cm, halfField * (26.7 / 100.0));
    auto* jawXSolid = new G4Box("Jaw_X", jawWidthH, jawLenH, jawThickHz);
    auto* jawXLV    = new G4LogicalVolume(jawXSolid, wMat, "Jaw_X");
    new G4PVPlacement(nullptr, G4ThreeVector(+(xOpenHalf + jawWidthH), 0., 73.3 * cm),
                      jawXLV, "Jaw_X1", worldLV, false, 0, checkOverlaps);
    new G4PVPlacement(nullptr, G4ThreeVector(-(xOpenHalf + jawWidthH), 0., 73.3 * cm),
                      jawXLV, "Jaw_X2", worldLV, false, 1, checkOverlaps);
    headRegion->AddRootLogicalVolume(jawXLV);

    // 6. Head Shielding (Lead barrel + top cap)
    auto* shieldBarrelSolid = new G4Tubs(
        "HeadShielding_Barrel_Pb", 6.0 * cm, 18.0 * cm, 8.0 * cm, 0.0, 360.0 * deg);
    auto* shieldBarrelLV = new G4LogicalVolume(shieldBarrelSolid, pbMat, "HeadShielding_Barrel_Pb");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 95.0 * cm),
                      shieldBarrelLV, "HeadShielding_Barrel_Pb", worldLV, false, 0, checkOverlaps);

    auto* shieldCapSolid = new G4Tubs(
        "HeadShielding_Cap_Pb", 1.5 * cm, 18.0 * cm, 4.0 * cm, 0.0, 360.0 * deg);
    auto* shieldCapLV = new G4LogicalVolume(shieldCapSolid, pbMat, "HeadShielding_Cap_Pb");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 107.0 * cm),
                      shieldCapLV, "HeadShielding_Cap_Pb", worldLV, false, 0, checkOverlaps);

    // 7. Virtual Leakage Scoring Shell (Phase 4 bridge)
    auto* leakSolid = new G4Sphere(
        "LeakageShell", 42.0 * cm, 42.1 * cm, 0.0, 360.0 * deg, 0.0, 180.0 * deg);
    fLeakageShellLV = new G4LogicalVolume(leakSolid, airMat, "LeakageShell");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., 88.0 * cm),
                      fLeakageShellLV, "LeakageShell", worldLV, false, 0, checkOverlaps);

    // 8. Reference Water Phantom + IsoDoseVoxel (4x4x2 cm^3 centered at 3 cm depth)
    auto* phantomSolid = new G4Box("WaterPhantom", 20.0 * cm, 20.0 * cm, 20.0 * cm);
    auto* phantomLV    = new G4LogicalVolume(phantomSolid, waterMat, "WaterPhantom");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., -20.0 * cm),
                      phantomLV, "WaterPhantom", worldLV, false, 0, checkOverlaps);

    auto* voxelSolid = new G4Box("IsoDoseVoxel", 2.0 * cm, 2.0 * cm, 1.0 * cm);
    fIsoDoseVoxelLV  = new G4LogicalVolume(voxelSolid, waterMat, "IsoDoseVoxel");
    new G4PVPlacement(nullptr, G4ThreeVector(0., 0., +17.0 * cm),
                      fIsoDoseVoxelLV, "IsoDoseVoxel", phantomLV, false, 0, checkOverlaps);
    fIsoDoseVoxelMass = fIsoDoseVoxelLV->GetMass();

    // Visualization attributes
    auto* wVis = new G4VisAttributes(G4Colour(0.85, 0.20, 0.20, 0.90));
    wVis->SetForceSolid(true);
    targetWLV->SetVisAttributes(wVis);
    primColLV->SetVisAttributes(new G4VisAttributes(G4Colour(0.75, 0.35, 0.15, 0.80)));
    jawYLV->SetVisAttributes(new G4VisAttributes(G4Colour(0.65, 0.25, 0.25, 0.85)));
    jawXLV->SetVisAttributes(new G4VisAttributes(G4Colour(0.55, 0.20, 0.35, 0.85)));

    auto* cuVis = new G4VisAttributes(G4Colour(0.85, 0.55, 0.20, 0.90));
    cuVis->SetForceSolid(true);
    targetCuLV->SetVisAttributes(cuVis);
    ffLV->SetVisAttributes(cuVis);

    monLV->SetVisAttributes(new G4VisAttributes(G4Colour(0.95, 0.85, 0.20, 0.70)));
    auto* pbVis = new G4VisAttributes(G4Colour(0.45, 0.48, 0.55, 0.30));
    shieldBarrelLV->SetVisAttributes(pbVis);
    shieldCapLV->SetVisAttributes(pbVis);

    auto* shellVis = new G4VisAttributes(G4Colour(0.20, 0.90, 0.40, 0.15));
    shellVis->SetForceWireframe(true);
    fLeakageShellLV->SetVisAttributes(shellVis);
    phantomLV->SetVisAttributes(new G4VisAttributes(G4Colour(0.15, 0.55, 0.95, 0.25)));

    auto* voxelVis = new G4VisAttributes(G4Colour(1.0, 0.95, 0.10, 0.90));
    voxelVis->SetForceSolid(true);
    fIsoDoseVoxelLV->SetVisAttributes(voxelVis);

    fBiasedHeadVolumes = {
        targetWLV, targetCuLV, primColLV, ffLV, jawYLV, jawXLV, shieldBarrelLV, shieldCapLV
    };

    return worldPV;
}

void DetectorConstruction::ConstructSDandField() {
    if (IsRoomMode()) return;

    const G4double biasFactor = fPhysics ? fPhysics->GetPhotoNuclearBiasFactor() : 1.0;
    if (biasFactor > 1.0) {
        auto* biasOp = new PhotoNuclearBiasingOperator(biasFactor, "ORCI_PhotoNuclearBias");
        for (auto* lv : fBiasedHeadVolumes) {
            if (lv) biasOp->AttachTo(lv);
        }
    }
}

int DetectorConstruction::GetScoringSphereIndex(const G4LogicalVolume* lv) const {
    auto it = fSphereLVToIndex.find(lv);
    return (it != fSphereLVToIndex.end()) ? it->second : -1;
}

int DetectorConstruction::GetOrganIndex(const G4LogicalVolume* lv) const {
    auto it = fOrganLVToIndex.find(lv);
    return (it != fOrganLVToIndex.end()) ? it->second : -1;
}

G4bool DetectorConstruction::IsRoomScatterVolume(const G4LogicalVolume* lv) const {
    return fRoomScatterLVs.find(lv) != fRoomScatterLVs.end();
}

} // namespace orci

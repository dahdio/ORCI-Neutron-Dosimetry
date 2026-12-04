#ifndef ORCI_DETECTOR_CONSTRUCTION_HH
#define ORCI_DETECTOR_CONSTRUCTION_HH

#include "G4VUserDetectorConstruction.hh"
#include "globals.hh"
#include <array>
#include <memory>
#include <unordered_map>
#include <unordered_set>
#include <vector>

class G4GenericMessenger;
class G4LogicalVolume;
class G4VPhysicalVolume;

namespace orci {

class PhysicsList;

class DetectorConstruction : public G4VUserDetectorConstruction {
public:
    DetectorConstruction();
    ~DetectorConstruction() override;

    void SetPhysicsList(const PhysicsList* physics) { fPhysics = physics; }

    G4VPhysicalVolume* Construct() override;
    void ConstructSDandField() override;

    // Mode & geometry parameters
    void SetGeometryMode(const G4String& mode) { fMode = mode; }
    void SetFieldSizeCm(G4double sizeCm) { fFieldSizeCm = sizeCm; }
    void SetConcreteHFraction(G4double frac) { fConcreteHFraction = frac; }
    void SetPhantomMode(const G4String& mode) { fPhantomMode = mode; }

    G4bool IsRoomMode() const { return fMode == "room"; }
    G4double GetFieldSizeCm() const { return fFieldSizeCm; }
    G4double GetConcreteHFraction() const { return fConcreteHFraction; }
    const G4String& GetPhantomMode() const { return fPhantomMode; }

    // Stage A (head) accessors
    G4LogicalVolume* GetIsoDoseVoxelLogical() const { return fIsoDoseVoxelLV; }
    G4LogicalVolume* GetLeakageShellLogical() const { return fLeakageShellLV; }
    G4double GetIsoDoseVoxelMass() const { return fIsoDoseVoxelMass; }

    // Stage B (room) accessors
    int GetScoringSphereIndex(const G4LogicalVolume* lv) const;
    int GetOrganIndex(const G4LogicalVolume* lv) const;
    G4bool IsRoomScatterVolume(const G4LogicalVolume* lv) const;
    const std::array<G4double, 6>& GetOrganMassesKg() const { return fOrganMassesKg; }
    G4double GetScoringSphereVolumeCm3(int posIdx) const {
        if (posIdx >= 0 && posIdx < static_cast<int>(fSphereVolumesCm3.size())) {
            return fSphereVolumesCm3[posIdx];
        }
        return 0.0;
    }

private:
    void DefineCommands();
    G4VPhysicalVolume* ConstructLinacHead();

    const PhysicsList* fPhysics = nullptr;
    G4String fMode = "head"; // "head" (Stage A) or "room" (Stage B)
    G4double fFieldSizeCm = 10.0;
    G4double fConcreteHFraction = 0.010;
    G4String fPhantomMode = "anthro"; // "anthro" | "slab" | "room_only"

    // Stage A
    G4LogicalVolume* fIsoDoseVoxelLV = nullptr;
    G4LogicalVolume* fLeakageShellLV = nullptr;
    G4double fIsoDoseVoxelMass = 0.0;
    std::vector<G4LogicalVolume*> fBiasedHeadVolumes;

    // Stage B
    std::unordered_map<const G4LogicalVolume*, int> fSphereLVToIndex;
    std::unordered_map<const G4LogicalVolume*, int> fOrganLVToIndex;
    std::unordered_set<const G4LogicalVolume*> fRoomScatterLVs;
    std::vector<G4double> fSphereVolumesCm3;
    std::array<G4double, 6> fOrganMassesKg{};

    std::unique_ptr<G4GenericMessenger> fMessenger;
};

} // namespace orci

#endif // ORCI_DETECTOR_CONSTRUCTION_HH

#ifndef ORCI_TREATMENT_ROOM_CONSTRUCTION_HH
#define ORCI_TREATMENT_ROOM_CONSTRUCTION_HH

#include "globals.hh"
#include <array>
#include <unordered_map>
#include <vector>

class G4LogicalVolume;
class G4VPhysicalVolume;

namespace orci {

// Constructs the ORCI LINAC concrete vault, single-bend L-maze, borated-PE + Pb door,
// treatment couch, optional anthropomorphic human phantom (anthro / slab / room_only),
// and P01-P11 air scoring spheres.
class TreatmentRoomConstruction {
public:
    static constexpr int kNumOrgans = 6;

    TreatmentRoomConstruction() = default;
    ~TreatmentRoomConstruction() = default;

    G4VPhysicalVolume* Construct(G4double concreteHFraction,
                                 const G4String& phantomMode,
                                 std::vector<G4LogicalVolume*>& outSphereLVs,
                                 std::vector<G4LogicalVolume*>& outScatterLVs,
                                 std::vector<G4double>& outSphereVolumesCm3,
                                 std::unordered_map<const G4LogicalVolume*, int>& outOrganLVToIndex,
                                 std::array<G4double, kNumOrgans>& outOrganMassesKg);
};

} // namespace orci

#endif // ORCI_TREATMENT_ROOM_CONSTRUCTION_HH

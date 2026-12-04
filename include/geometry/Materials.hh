#ifndef ORCI_MATERIALS_HH
#define ORCI_MATERIALS_HH

#include "G4Material.hh"
#include "globals.hh"

namespace orci {

class Materials {
public:
    static Materials* Instance();

    G4Material* GetMaterial(const G4String& name);

    // Custom ORCI materials with S(alpha, beta) thermal-scattering hydrogen where applicable
    G4Material* WaterTS();
    G4Material* ConcreteTS(G4double hydrogenMassFraction = 0.010);
    G4Material* BoratedPolyethyleneTS();

    // Anthropomorphic phantom tissues (ICRP 110 / ICRU 44 with S(alpha,beta) bound H)
    G4Material* SoftTissueTS();
    G4Material* LungTS();
    G4Material* BoneTS();

private:
    Materials();
    ~Materials() = default;

    void BuildCustomMaterials();

    G4Material* fWaterTS = nullptr;
    G4Material* fConcreteTS = nullptr;
    G4Material* fBoratedPETS = nullptr;
    G4Material* fSoftTissueTS = nullptr;
    G4Material* fLungTS = nullptr;
    G4Material* fBoneTS = nullptr;
};

} // namespace orci

#endif // ORCI_MATERIALS_HH

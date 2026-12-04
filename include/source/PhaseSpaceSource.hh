#ifndef ORCI_PHASE_SPACE_SOURCE_HH
#define ORCI_PHASE_SPACE_SOURCE_HH

#include "G4ThreeVector.hh"
#include "globals.hh"
#include <vector>

namespace orci {

struct PhaseSpaceParticle {
    G4double x_cm = 0.0;
    G4double y_cm = 0.0;
    G4double z_cm = 0.0;
    G4double dir_x = 0.0;
    G4double dir_y = 0.0;
    G4double dir_z = -1.0;
    G4double ekin_MeV = 1.0;
    G4double weight = 1.0;
};

// Thread-safe shared phase-space loader for Stage A -> Stage B neutron handoff.
// Reads Geant4 CSV ntuples (*_nt_leakage_neutrons*.csv) once into memory and
// serves randomly sampled neutrons rotated by the configured gantry angle.
class PhaseSpaceSource {
public:
    static PhaseSpaceSource* Instance();

    G4bool LoadFromPrefix(const G4String& stageAPrefix);
    void Clear();

    G4bool IsLoaded() const { return !fParticles.empty(); }
    std::size_t Size() const { return fParticles.size(); }
    G4double TotalWeight() const { return fTotalWeight; }
    G4double SourceRelUnc() const;
    G4int StageAPrimaryElectrons() const { return fStageAPrimaryElectrons; }
    G4double StageAIsoDoseGyPerE() const { return fStageAIsoDoseGyPerE; }
    const G4String& LoadedPrefix() const { return fLoadedPrefix; }

    // Samples one neutron (uniformly over stored records) and scales its weight
    // so that N_stageB histories preserve the exact total leaked weight per Stage A electron.
    const PhaseSpaceParticle& SampleParticle(G4double& outScaledWeight, G4int nStageBEvents) const;

    // Rotates position & direction around Y (couch/gantry axis) by gantryAngleDeg
    static void ApplyGantryRotation(G4ThreeVector& pos, G4ThreeVector& dir, G4double gantryAngleDeg);

private:
    PhaseSpaceSource() = default;
    ~PhaseSpaceSource() = default;

    G4String fLoadedPrefix;
    std::vector<PhaseSpaceParticle> fParticles;
    G4double fTotalWeight = 0.0;
    G4double fSumWeight2 = 0.0;
    G4int fStageAPrimaryElectrons = 1;
    G4double fStageAIsoDoseGyPerE = 0.0;
};

} // namespace orci

#endif // ORCI_PHASE_SPACE_SOURCE_HH

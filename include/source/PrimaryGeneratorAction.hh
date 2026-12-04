#ifndef ORCI_PRIMARY_GENERATOR_ACTION_HH
#define ORCI_PRIMARY_GENERATOR_ACTION_HH

#include "G4VUserPrimaryGeneratorAction.hh"
#include "globals.hh"
#include <memory>

class G4GeneralParticleSource;
class G4ParticleGun;
class G4Event;

namespace orci {

class DetectorConstruction;

class PrimaryGeneratorAction : public G4VUserPrimaryGeneratorAction {
public:
    explicit PrimaryGeneratorAction(const DetectorConstruction* detector);
    ~PrimaryGeneratorAction() override;

    void GeneratePrimaries(G4Event* event) override;

private:
    const DetectorConstruction* fDetector;
    std::unique_ptr<G4GeneralParticleSource> fGPS;
    std::unique_ptr<G4ParticleGun> fGun;
};

} // namespace orci

#endif // ORCI_PRIMARY_GENERATOR_ACTION_HH

#include <iostream>
#include <memory>

#include "G4RunManagerFactory.hh"
#include "G4UImanager.hh"
#ifndef ORCI_HEADLESS
#include "G4UIExecutive.hh"
#include "G4VisExecutive.hh"
#endif
#include "Randomize.hh"

#include "geometry/DetectorConstruction.hh"
#include "physics/PhysicsList.hh"
#include "actions/ActionInitialization.hh"

int main(int argc, char** argv) {
    G4Random::setTheEngine(new CLHEP::RanecuEngine);

    // Create multithreaded run manager by default (uses available CPU threads on Windows 11)
    auto runManager = std::unique_ptr<G4RunManager>(
        G4RunManagerFactory::CreateRunManager(G4RunManagerType::Default)
    );

    auto* detector = new orci::DetectorConstruction();
    auto* physics = new orci::PhysicsList(1);
    detector->SetPhysicsList(physics);

    runManager->SetUserInitialization(detector);
    runManager->SetUserInitialization(physics);

    runManager->SetUserInitialization(new orci::ActionInitialization(detector, physics));

    auto* uiManager = G4UImanager::GetUIpointer();

    if (argc > 1) {
        G4String arg1 = argv[1];
#ifndef ORCI_HEADLESS
        if ((arg1 == "--gui" || arg1 == "-g") && argc > 2) {
            // Interactive visualization mode using a custom startup macro (e.g. macros/vis_bunker_gui.mac)
            auto visManager = std::make_unique<G4VisExecutive>();
            visManager->Initialize();

            auto ui = std::make_unique<G4UIExecutive>(1, argv);
            uiManager->ApplyCommand(G4String("/control/execute ") + argv[2]);
            ui->SessionStart();
            return 0;
        }
#endif
        // Batch mode: execute macro supplied on command line
        G4String command = "/control/execute ";
        G4int status = uiManager->ApplyCommand(command + arg1);
        if (status != 0) {
            G4cerr << "[ORCI] Macro execution failed with status " << status
                   << " for: " << arg1 << G4endl;
            return status;
        }
    } else {
#ifdef ORCI_HEADLESS
        std::cerr << "[ORCI] Headless batch build: supply a Geant4 macro file as argv[1]." << std::endl;
        return 1;
#else
        // Interactive visualization mode (Win32 OpenGL)
        auto visManager = std::make_unique<G4VisExecutive>();
        visManager->Initialize();

        auto ui = std::make_unique<G4UIExecutive>(argc, argv);
        uiManager->ApplyCommand("/control/execute macros/init_vis.mac");
        ui->SessionStart();
#endif
    }

    return 0;
}

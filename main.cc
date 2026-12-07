#if defined(_WIN32) && !defined(ORCI_HEADLESS)
#define NOMINMAX
#include <windows.h>
#include <commdlg.h>
#endif

#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <memory>
#include <sstream>
#include <string>

#include "G4RunManagerFactory.hh"
#include "G4UImanager.hh"
#include "G4UImessenger.hh"
#include "G4UIcmdWithAString.hh"
#include "G4UIcmdWithoutParameter.hh"
#ifndef ORCI_HEADLESS
#include "G4UIExecutive.hh"
#include "G4VisExecutive.hh"
#endif
#include "Randomize.hh"

#include "geometry/DetectorConstruction.hh"
#include "physics/PhysicsList.hh"
#include "actions/ActionInitialization.hh"
#include "actions/RunAction.hh"

namespace {

class OrciGuiMacroMessenger : public G4UImessenger {
public:
    explicit OrciGuiMacroMessenger(std::filesystem::path baseDir)
        : fBaseDir(std::move(baseDir)) {
        fRunMacroCmd = std::make_unique<G4UIcmdWithAString>("/orci/runMacro", this);
        fRunMacroCmd->SetGuidance("Restore project directory and execute a macro file safely.");

#if defined(_WIN32) && !defined(ORCI_HEADLESS)
        fBrowseCmd = std::make_unique<G4UIcmdWithoutParameter>("/orci/browseAndRunMacro", this);
        fBrowseCmd->SetGuidance("Browse and smart-run ANY .mac file (in-place or fresh PreInit/--gui process).");

        fOpenBunkerCmd = std::make_unique<G4UIcmdWithoutParameter>("/orci/openBunkerGui", this);
        fOpenBunkerCmd->SetGuidance("Open the interactive 3D ORCI Bunker, L-Maze & Patient Phantom GUI.");

        fOpenHeadCmd = std::make_unique<G4UIcmdWithoutParameter>("/orci/openHeadGui", this);
        fOpenHeadCmd->SetGuidance("Open the interactive 3D ORCI LINAC Head GUI.");
#endif
    }

    void SetNewValue(G4UIcommand* cmd, G4String val) override {
        namespace fs = std::filesystem;
        std::error_code ec;
        fs::current_path(fBaseDir, ec);

        if (cmd == fRunMacroCmd.get()) {
            fs::path p(static_cast<const std::string&>(val));
            if (p.is_relative()) p = fBaseDir / p;
            auto* ui = G4UImanager::GetUIpointer();
            ui->ApplyCommand(G4String("/control/execute ") + p.lexically_normal().generic_string());
            ui->ApplyCommand("/vis/viewer/flush");
            return;
        }

#if defined(_WIN32) && !defined(ORCI_HEADLESS)
        if (cmd == fOpenBunkerCmd.get()) {
            LaunchExternalMacro((fBaseDir / "macros" / "vis_bunker_gui.mac").string());
            return;
        }
        if (cmd == fOpenHeadCmd.get()) {
            LaunchExternalMacro((fBaseDir / "macros" / "init_vis.mac").string());
            return;
        }
        if (cmd == fBrowseCmd.get()) {
            char fileBuf[MAX_PATH] = "";
            std::string initDir = (fBaseDir / "macros").string();
            OPENFILENAMEA ofn{};
            ofn.lStructSize = sizeof(ofn);
            ofn.lpstrFilter = "Geant4 Macro Files (*.mac)\0*.mac\0All Files (*.*)\0*.*\0";
            ofn.lpstrFile = fileBuf;
            ofn.nMaxFile = MAX_PATH;
            ofn.lpstrInitialDir = initDir.c_str();
            ofn.lpstrTitle = "Select Any Geant4 Macro File (.mac) to Run";
            ofn.Flags = OFN_PATHMUSTEXIST | OFN_FILEMUSTEXIST | OFN_NOCHANGEDIR;

            if (!GetOpenFileNameA(&ofn)) return;

            std::string macPath(fileBuf);
            std::ifstream fin(macPath);
            std::stringstream buf;
            buf << fin.rdbuf();
            std::string content = buf.str();

            const bool needsFreshProcess =
                (content.find("/run/numberOfThreads") != std::string::npos) ||
                (content.find("/run/initialize") != std::string::npos) ||
                (content.find("/orci/geometry/mode") != std::string::npos) ||
                (content.find("/orci/geometry/concreteHFraction") != std::string::npos) ||
                (content.find("/orci/geometry/phantomMode") != std::string::npos) ||
                (content.find("/vis/open") != std::string::npos);

            if (!needsFreshProcess) {
                auto* ui = G4UImanager::GetUIpointer();
                ui->ApplyCommand(G4String("/control/execute ") + macPath);
                ui->ApplyCommand("/vis/viewer/flush");
            } else {
                LaunchExternalMacro(macPath);
            }
        }
#endif
    }

private:
#if defined(_WIN32) && !defined(ORCI_HEADLESS)
    void LaunchExternalMacro(const std::string& macPath) const {
        const std::string runner = "C:\\Geant4\\workbench\\run_any_macro.ps1";
        if (std::filesystem::exists(runner)) {
            std::string launchCmd =
                "start \"\" powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass "
                "-File \"" + runner + "\" -MacroPath \"" + macPath + "\"";
            std::system(launchCmd.c_str());
        } else {
            std::string exePath = (fBaseDir / "b" / "orci_neutron.exe").string();
            std::string launchCmd = "start \"\" \"" + exePath + "\" \"" + macPath + "\"";
            std::system(launchCmd.c_str());
        }
    }
    std::unique_ptr<G4UIcmdWithoutParameter> fBrowseCmd;
    std::unique_ptr<G4UIcmdWithoutParameter> fOpenBunkerCmd;
    std::unique_ptr<G4UIcmdWithoutParameter> fOpenHeadCmd;
#endif
    std::filesystem::path fBaseDir;
    std::unique_ptr<G4UIcmdWithAString> fRunMacroCmd;
};

} // namespace

int main(int argc, char** argv) {
    G4Random::setTheEngine(new CLHEP::RanecuEngine);

    const auto startupDir = std::filesystem::current_path();
    orci::RunAction::SetBaseDir(startupDir.generic_string());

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

    auto guiMacroMessenger = std::make_unique<OrciGuiMacroMessenger>(startupDir);

    auto* uiManager = G4UImanager::GetUIpointer();
    uiManager->SetMacroSearchPath(startupDir.generic_string());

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

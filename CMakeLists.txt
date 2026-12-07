cmake_minimum_required(VERSION 3.16)

project(ORCINeutronDosimetry
    VERSION 0.1.0
    DESCRIPTION "Monte Carlo Spatial Neutron Dosimetry for ORCI LINAC Treatment Room"
    LANGUAGES CXX
)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(ORCI_HEADLESS "Build batch-only headless binary without OpenGL/Qt UI (for Linux/Docker)" OFF)

# Locate Geant4 11.x (batch-only when ORCI_HEADLESS=ON, UI+Vis locally)
if(ORCI_HEADLESS)
    find_package(Geant4 REQUIRED)
else()
    find_package(Geant4 REQUIRED ui_all vis_all)
endif()
include(${Geant4_USE_FILE})

file(GLOB_RECURSE APP_SOURCES CONFIGURE_DEPENDS
    "${PROJECT_SOURCE_DIR}/src/*.cc"
)
file(GLOB_RECURSE APP_HEADERS CONFIGURE_DEPENDS
    "${PROJECT_SOURCE_DIR}/include/*.hh"
)

add_executable(orci_neutron main.cc ${APP_SOURCES} ${APP_HEADERS})
if(WIN32)
    target_compile_definitions(orci_neutron PRIVATE WIN32 _WINDOWS NOMINMAX)
endif()
if(ORCI_HEADLESS)
    target_compile_definitions(orci_neutron PRIVATE ORCI_HEADLESS)
endif()

target_include_directories(orci_neutron PRIVATE
    "${PROJECT_SOURCE_DIR}/include"
)

target_link_libraries(orci_neutron PRIVATE
    ${Geant4_LIBRARIES}
)
if(WIN32 AND NOT ORCI_HEADLESS)
    target_link_libraries(orci_neutron PRIVATE comdlg32)
endif()

if(MSVC)
    target_compile_options(orci_neutron PRIVATE /W3 /MP /EHsc)
else()
    target_compile_options(orci_neutron PRIVATE -Wall -Wextra -Wpedantic)
endif()

# Copy macros and configs to build directory for direct execution if needed
file(COPY "${PROJECT_SOURCE_DIR}/macros" DESTINATION "${PROJECT_BINARY_DIR}")
file(COPY "${PROJECT_SOURCE_DIR}/config" DESTINATION "${PROJECT_BINARY_DIR}")

message(STATUS "=== ORCI Neutron Dosimetry Configured ===")
message(STATUS "  Geant4 version : ${Geant4_VERSION}")
message(STATUS "  C++ standard   : ${CMAKE_CXX_STANDARD}")

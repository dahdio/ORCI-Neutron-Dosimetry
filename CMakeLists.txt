cmake_minimum_required(VERSION 3.16)

project(ORCINeutronDosimetry
    VERSION 0.1.0
    DESCRIPTION "Monte Carlo Spatial Neutron Dosimetry for ORCI LINAC Treatment Room"
    LANGUAGES CXX
)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# Locate Geant4 11.x with available UI and visualization drivers (Win32 OpenGL)
find_package(Geant4 REQUIRED ui_all vis_all)
include(${Geant4_USE_FILE})

file(GLOB_RECURSE APP_SOURCES CONFIGURE_DEPENDS
    "${PROJECT_SOURCE_DIR}/src/*.cc"
)
file(GLOB_RECURSE APP_HEADERS CONFIGURE_DEPENDS
    "${PROJECT_SOURCE_DIR}/include/*.hh"
)

add_executable(orci_neutron main.cc ${APP_SOURCES} ${APP_HEADERS})

target_include_directories(orci_neutron PRIVATE
    "${PROJECT_SOURCE_DIR}/include"
)

target_link_libraries(orci_neutron PRIVATE
    ${Geant4_LIBRARIES}
)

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

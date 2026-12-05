# ORCI Spatial Neutron Dosimetry: Hugging Face Spaces Docker Image (16 GB RAM, 2 vCPU)
# Installs prebuilt Linux Geant4 11.x + ENDF/B-VIII.0 nuclear data via conda-forge,
# compiles the headless C++17 orci_neutron executable, and serves FastAPI on port 7860.

FROM condaforge/miniforge3:latest

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    ORCI_G4_THREADS=2 \
    ORCI_MAX_ONLINE_HISTORIES=15000

# 1. Install prebuilt Linux Geant4 + nuclear data + C++ toolchain + FastAPI stack
RUN mamba install -y -c conda-forge \
        python=3.11 \
        geant4 \
        cxx-compiler \
        cmake \
        make \
        fastapi \
        uvicorn \
        numpy \
        pydantic \
    && mamba clean -afy

# 2. Create non-root user (UID 1000 required by Hugging Face Spaces)
RUN useradd -m -u 1000 user
WORKDIR /app

# 3. Copy C++ source, configs, macros, backend, and precomputed Geant4 datasets
COPY --chown=user:user CMakeLists.txt main.cc /app/
COPY --chown=user:user include/ /app/include/
COPY --chown=user:user src/ /app/src/
COPY --chown=user:user config/ /app/config/
COPY --chown=user:user macros/ /app/macros/
COPY --chown=user:user backend/ /app/backend/
COPY --chown=user:user output/ /app/output/

# 4. Compile headless Linux Geant4 executable into /app/b/orci_neutron
RUN bash -lc "source /opt/conda/etc/profile.d/conda.sh && conda activate base && \
    cmake -S /app -B /app/b -DORCI_HEADLESS=ON -DCMAKE_BUILD_TYPE=Release && \
    cmake --build /app/b -j 2" \
    && mkdir -p /app/output/logs /app/output/dose_maps \
    && chown -R user:user /app

USER user
ENV HOME=/home/user \
    PATH="/opt/conda/bin:$PATH" \
    ORCI_EXE_PATH="/app/b/orci_neutron"

EXPOSE 7860

CMD ["bash", "-lc", "source /opt/conda/etc/profile.d/conda.sh && conda activate base && exec uvicorn backend.server:app --host 0.0.0.0 --port 7860"]

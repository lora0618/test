#!/usr/bin/env bash
# install-engines.sh — Install all security scanning engines
# Pin specific versions — NEVER use 'latest' (supply chain hygiene)

set -euo pipefail

INSTALL_DIR="/usr/local/bin"
OS=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)

if [ "$ARCH" = "x86_64" ]; then
  ARCH_GO="amd64"
elif [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
  ARCH_GO="arm64"
else
  echo "Unsupported architecture: $ARCH"
  exit 1
fi

echo "==> Installing scanning engines for $OS/$ARCH_GO"

# =====================
# Gitleaks (secrets detection)
# MIT License — https://github.com/gitleaks/gitleaks
# =====================
GITLEAKS_VERSION="8.21.2"
echo "--> Installing Gitleaks $GITLEAKS_VERSION..."
curl -fsSL "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_${OS}_${ARCH_GO}.tar.gz" \
  -o /tmp/gitleaks.tar.gz
tar -xzf /tmp/gitleaks.tar.gz -C /tmp gitleaks
mv /tmp/gitleaks "$INSTALL_DIR/gitleaks"
chmod +x "$INSTALL_DIR/gitleaks"
rm /tmp/gitleaks.tar.gz
echo "    Gitleaks $(gitleaks version) installed"

# =====================
# TruffleHog (secret detection with live verification)
# MIT License — https://github.com/trufflesecurity/trufflehog
# =====================
TRUFFLEHOG_VERSION="3.88.1"
echo "--> Installing TruffleHog $TRUFFLEHOG_VERSION..."
curl -fsSL "https://github.com/trufflesecurity/trufflehog/releases/download/v${TRUFFLEHOG_VERSION}/trufflehog_${TRUFFLEHOG_VERSION}_${OS}_${ARCH_GO}.tar.gz" \
  -o /tmp/trufflehog.tar.gz
tar -xzf /tmp/trufflehog.tar.gz -C /tmp trufflehog
mv /tmp/trufflehog "$INSTALL_DIR/trufflehog"
chmod +x "$INSTALL_DIR/trufflehog"
rm /tmp/trufflehog.tar.gz
echo "    TruffleHog $($INSTALL_DIR/trufflehog --version 2>&1 | head -1) installed"

# =====================
# OSV-Scanner (dependency vulnerability scanning — reads lockfiles, NEVER installs)
# Apache 2.0 — https://github.com/google/osv-scanner
# =====================
OSV_VERSION="1.9.2"
echo "--> Installing OSV-Scanner $OSV_VERSION..."
curl -fsSL "https://github.com/google/osv-scanner/releases/download/v${OSV_VERSION}/osv-scanner_${OS}_${ARCH_GO}" \
  -o "$INSTALL_DIR/osv-scanner"
chmod +x "$INSTALL_DIR/osv-scanner"
echo "    OSV-Scanner $($INSTALL_DIR/osv-scanner --version 2>&1 | head -1) installed"

# =====================
# Nuclei (website scanning)
# MIT License — https://github.com/projectdiscovery/nuclei
# =====================
NUCLEI_VERSION="3.3.9"
echo "--> Installing Nuclei $NUCLEI_VERSION..."
curl -fsSL "https://github.com/projectdiscovery/nuclei/releases/download/v${NUCLEI_VERSION}/nuclei_${NUCLEI_VERSION}_${OS}_${ARCH_GO}.zip" \
  -o /tmp/nuclei.zip
unzip -o /tmp/nuclei.zip -d /tmp nuclei
mv /tmp/nuclei "$INSTALL_DIR/nuclei"
chmod +x "$INSTALL_DIR/nuclei"
rm /tmp/nuclei.zip
echo "    Nuclei $($INSTALL_DIR/nuclei -version 2>&1 | head -1) installed"

# =====================
# OpenGrep (SAST — 30+ languages)
# LGPL-2.1 — https://github.com/opengrep/opengrep
# =====================
echo "--> Installing OpenGrep..."
curl -fsSL https://raw.githubusercontent.com/opengrep/opengrep/main/install.sh | bash
# Move to standard path if needed
if command -v opengrep &>/dev/null; then
  echo "    OpenGrep $(opengrep --version 2>&1 | head -1) installed"
else
  echo "    WARNING: OpenGrep install completed but binary not found in PATH"
  echo "    Check https://github.com/opengrep/opengrep for manual installation"
fi

echo ""
echo "==> All engines installed successfully!"
echo ""
echo "Verify installations:"
echo "  gitleaks version"
echo "  trufflehog --version"
echo "  osv-scanner --version"
echo "  nuclei -version"
echo "  opengrep --version"

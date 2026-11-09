#!/usr/bin/env bash
# Ejecútalo UNA vez en la VM base de Ubuntu Server, cuando aún tiene adaptador NAT (con Internet):
#   bash preparar_vm.sh
# Después apágala y clónala en "servidor" y "atacante" (ver manual de instalación).
set -euo pipefail
sudo apt-get update
sudo apt-get install -y nginx openssh-server nmap dnsutils curl
sudo systemctl disable --now systemd-networkd-wait-online.service 2>/dev/null || true
echo '<h1>CrediNube · servidor DMZ (laboratorio)</h1>' | sudo tee /var/www/html/index.html >/dev/null
# Elimina la configuración de red generada por el instalador para que no choque con la nuestra.
sudo rm -f /etc/netplan/50-cloud-init.yaml
echo 'network: {config: disabled}' | sudo tee /etc/cloud/cloud.cfg.d/99-disable-network-config.cfg >/dev/null
# Deja una red por DHCP mientras siga en NAT (se reemplaza después por el netplan del kit).
printf 'network:\n  version: 2\n  ethernets:\n    enp0s3:\n      dhcp4: true\n' | sudo tee /etc/netplan/60-credinube.yaml >/dev/null
sudo chmod 600 /etc/netplan/60-credinube.yaml
echo "Listo. nginx, ssh, nmap, dig y curl instalados. Apaga la VM con: sudo poweroff"

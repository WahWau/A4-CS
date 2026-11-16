# =====================================================================
# CrediNube · Infraestructura HEREDADA (intencionalmente insegura)
# Tu equipo recibe este archivo del "proveedor anterior" de CrediNube.
# Misión: encontrar los riesgos, corregirlos y DEMOSTRAR la corrección.
# NO ejecutes `terraform apply` sin autorización de tu docente.
# =====================================================================

terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 4.0"
    }
  }
}

provider "aws" {
  region     = "us-east-1"
  access_key = "AKIAEJEMPLOFICTI0001"                       # Clave de ACCESO
  secret_key = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEJEMPLOFICTICIO" # Clave SECRETA
}

variable "equipo" {
  type        = string
  description = "Identificador único del equipo, p. ej. equipo07-abc (los buckets son globales)"
}

# --- Almacenamiento de respaldos de clientes -------------------------
resource "aws_s3_bucket" "respaldos" {
  bucket = "credinube-respaldos-${var.equipo}"
  acl    = "public-read"

  tags = {
    Proyecto = "CrediNube"
  }
}

# --- Permisos para la API --------------------------------------------
resource "aws_iam_policy" "api" {
  name = "credinube-api-policy"
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "s3:*"
      Resource = "*"
    }]
  })
}

# --- Red de la API ---------------------------------------------------
resource "aws_security_group" "api" {
  name        = "credinube-api-sg"
  description = "SG de la API"

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    from_port   = 3000
    to_port     = 3000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]  //Ingreso desde Anywhere (0.0.0.0)
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]  //Egreso a Anywhere (0.0.0.0)
  }
}

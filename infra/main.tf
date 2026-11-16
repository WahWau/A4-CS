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
  access_key = "AKIAEJEMPLOFICTI0001"                       # datos ficticios
  secret_key = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEJEMPLOFICTICIO" # datos ficticios
}

variable "equipo" {
  type        = string
  description = "Identificador único del equipo, p. ej. equipo07-abc (los buckets son globales)"
}

# --- Almacenamiento de respaldos de clientes -------------------------
resource "aws_s3_bucket" "respaldos" {
  bucket = "credinube-respaldos-${var.equipo}"
  
  tags = {
    Proyecto = "CrediNube"
  }
# Control 1 · ACL deshabilitadas: solo las políticas deciden quién accede.
  resource "aws_s3_bucket_ownership_controls" "respaldos" {
  bucket = aws_s3_bucket.respaldos.id
  rule {
    object_ownership = "BucketOwnerEnforced"   # PISTA: una de tres (BucketOwnerEnforced,, BucketOwnerPreferred, ObjectWirter); busca la que DESHABILITA las ACL
  }
}

# Control 2 · Bloqueo de acceso público (las cuatro opciones).
resource "aws_s3_bucket_public_access_block" "respaldos" {
  bucket                  = aws_s3_bucket.respaldos.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Control 3 · Cifrado con llave propia (KMS) y rotación automática.
resource "aws_kms_key" "respaldos" {
  description             = "Cifrado de respaldos CrediNube"
  enable_key_rotation     = true
  deletion_window_in_days = 7
}

resource "aws_s3_bucket_server_side_encryption_configuration" "respaldos" {
  bucket = aws_s3_bucket.respaldos.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"                  # PISTA: algoritmo para usar KMS
      kms_master_key_id = aws_kms_key.respaldos.arn   # (tmb puede ser .id creo, pero aws recomienda ese) PISTA: atributo que identifica la llave
    }
    bucket_key_enabled = true
  }
}

# Control 4 · Versionado (recuperar versiones anteriores).
resource "aws_s3_bucket_versioning" "respaldos" {
  bucket = aws_s3_bucket.respaldos.id
  versioning_configuration {
    status = "Enabled"
  }
}

# Control 5 · Solo conexiones cifradas (TLS): se NIEGA todo lo que llegue sin TLS.
data "aws_iam_policy_document" "solo_tls" {
  statement {
    sid     = "DenegarSinTLS"
    effect  = "Deny"                     # PISTA: ¿permitir o negar?
    actions = ["s3:*"]
    resources = [
      aws_s3_bucket.respaldos.arn,
      "${aws_s3_bucket.respaldos.arn}/*",
    ]
    principals {
      type        = "*"
      identifiers = ["*"]
    }
    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]               # PISTA: ¿cuándo se debe negar?
    }
  }
}

resource "aws_s3_bucket_policy" "respaldos" {
  bucket     = aws_s3_bucket.respaldos.id
  policy     = data.aws_iam_policy_document.solo_tls.json
  depends_on = [aws_s3_bucket_public_access_block.respaldos]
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
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

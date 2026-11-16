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

# --- CONTROL 2 (obligatorio) · Mínimo privilegio ---------------------
# Learner Lab restringe IAM: con false, la política se escribe y se revisa, pero no se crea.
variable "crear_politica_iam" {
  type    = bool
  default = false
}

# PISTA: la API solo necesita LEER y ESCRIBIR archivos de reportes.
# Investiga los nombres exactos de esas dos acciones en la documentación de S3.
# --- Permisos para la API --------------------------------------------
data "aws_iam_policy_document" "api" {
  statement {
    sid       = "LeerEscribirSoloReportes"
    effect    = "Allow"
    actions   = ["s3:GetObject", "s3:PutObject"]
    resources = ["${aws_s3_bucket.respaldos.arn}/reportes/*"]   # PISTA: solo la carpeta de reportes
  }
  statement {
    sid       = "UsarLlaveDelBucket"
    effect    = "Allow"
    actions   = ["kms:Decrypt", "kms:GenerateDataKey"]   # PISTA: descifrar al leer y generar llave de datos al escribir
    resources = [aws_kms_key.respaldos.arn]
  }
}

resource "aws_iam_policy" "api" {
  count  = var.crear_politica_iam ? 1 : 0
  name   = "credinube-api-policy-${var.equipo}"
  policy = data.aws_iam_policy_document.api.json
}

# --- Red de la API ---------------------------------------------------

# --- RETO OPCIONAL · Red (puerto SSH y API) --------------------------
variable "cidr_balanceador" {
  type    = string
  default = "10.0.1.0/24"   # subred ficticia del balanceador de carga
}

resource "aws_security_group" "api" {
  name        = "credinube-api-sg-${var.equipo}"
  description = "API CrediNube: entrada solo desde el balanceador"

  ingress {
    description = "TCP localhost para ejecutar aplicaciones y pruebas de API"
    from_port   = 3000
    to_port     = 3000
    protocol    = "tcp"
    cidr_blocks = [var.cidr_balanceador]        # PISTA: usa la variable de arriba, no 0.0.0.0/0
  }

  egress {
    description = "HTTPS saliente (APIs de AWS)"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"] # Sigue siendo un hallazgo: documéntalo en tu ficha
  }
}

# --- CONTROL 3 está en la guía: quitar las llaves escritas en el bloque provider ---



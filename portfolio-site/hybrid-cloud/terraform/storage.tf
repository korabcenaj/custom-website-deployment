resource "google_storage_bucket" "backups" {
  project                     = var.project_id
  name                        = "${var.project_id}-hybrid-backups"
  location                    = var.region
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false
  labels                      = local.labels

  versioning { enabled = true }
  soft_delete_policy { retention_duration_seconds = 0 }

  lifecycle_rule {
    condition {
      age            = 7
      matches_prefix = ["daily/"]
    }
    action { type = "Delete" }
  }
  lifecycle_rule {
    condition {
      age            = 28
      matches_prefix = ["weekly/"]
    }
    action { type = "Delete" }
  }
  lifecycle_rule {
    condition {
      age            = 90
      matches_prefix = ["monthly/"]
    }
    action { type = "Delete" }
  }
  lifecycle_rule {
    condition {
      days_since_noncurrent_time = 7
    }
    action { type = "Delete" }
  }
}

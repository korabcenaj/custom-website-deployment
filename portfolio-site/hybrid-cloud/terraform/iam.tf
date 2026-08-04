resource "google_service_account" "backup" {
  project      = var.project_id
  account_id   = "hybrid-k3s-backup"
  display_name = "Hybrid k3s encrypted backup uploader"
}

resource "google_service_account" "registry" {
  project      = var.project_id
  account_id   = "hybrid-registry-reader"
  display_name = "Hybrid k3s short-lived registry token issuer"
}

resource "google_project_iam_custom_role" "backup_objects" {
  project     = var.project_id
  role_id     = "hybridBackupObjects"
  title       = "Hybrid backup object create and verify"
  description = "Create, list, and verify encrypted objects in the dedicated backup bucket."
  permissions = ["storage.objects.create", "storage.objects.get", "storage.objects.list"]
  stage       = "GA"
}

resource "google_storage_bucket_iam_member" "backup_objects" {
  bucket = google_storage_bucket.backups.name
  role   = google_project_iam_custom_role.backup_objects.name
  member = google_service_account.backup.member
}

resource "google_project_iam_member" "backup_log_writer" {
  project = var.project_id
  role    = "roles/logging.logWriter"
  member  = google_service_account.backup.member
}

# A separate identity refreshes a short-lived pull token in k3s. The repository
# remains private and the backup workload receives no registry permission.
resource "google_artifact_registry_repository_iam_member" "registry_image_reader" {
  project    = var.project_id
  location   = google_artifact_registry_repository.containers.location
  repository = google_artifact_registry_repository.containers.repository_id
  role       = "roles/artifactregistry.reader"
  member     = google_service_account.registry.member
}

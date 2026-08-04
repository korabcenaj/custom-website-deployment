locals {
  backup_wif_audience = "//iam.googleapis.com/projects/${data.google_project.current.number}/locations/global/workloadIdentityPools/homelab-k3s/providers/k3s-provider"
}

resource "google_iam_workload_identity_pool" "homelab" {
  project                   = var.project_id
  workload_identity_pool_id = "homelab-k3s"
  display_name              = "Homelab k3s"
  description               = "Keyless federation for the local k3s backup workload."
}

resource "google_iam_workload_identity_pool_provider" "k3s" {
  project                            = var.project_id
  workload_identity_pool_id          = google_iam_workload_identity_pool.homelab.workload_identity_pool_id
  workload_identity_pool_provider_id = "k3s-provider"
  display_name                       = "k3s service accounts"
  description                        = "Validates projected k3s service-account tokens using the cluster public JWKS."
  attribute_mapping = {
    "google.subject" = "assertion.sub"
  }
  oidc {
    issuer_uri        = "https://kubernetes.default.svc.cluster.local"
    allowed_audiences = [local.backup_wif_audience]
    jwks_json         = file("${path.module}/k3s-jwks.json")
  }
}

resource "google_service_account_iam_member" "backup_wif" {
  service_account_id = google_service_account.backup.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principal://iam.googleapis.com/${google_iam_workload_identity_pool.homelab.name}/subject/system:serviceaccount:hybrid-cloud:backup"
  depends_on         = [google_iam_workload_identity_pool_provider.k3s]
}

resource "google_service_account_iam_member" "registry_wif" {
  service_account_id = google_service_account.registry.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principal://iam.googleapis.com/${google_iam_workload_identity_pool.homelab.name}/subject/system:serviceaccount:hybrid-cloud:registry-auth"
  depends_on         = [google_iam_workload_identity_pool_provider.k3s]
}

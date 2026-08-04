resource "google_firebase_project" "portfolio" {
  provider   = google-beta
  project    = var.project_id
  depends_on = [google_project_service.apis]
}

resource "google_firebase_hosting_site" "portfolio" {
  provider   = google-beta
  project    = var.project_id
  site_id    = var.firebase_site_id
  depends_on = [google_firebase_project.portfolio]

  lifecycle { prevent_destroy = true }
}

resource "google_firebase_hosting_custom_domain" "apex" {
  provider              = google-beta
  project               = var.project_id
  site_id               = google_firebase_hosting_site.portfolio.site_id
  custom_domain         = var.domain_name
  cert_preference       = "GROUPED"
  wait_dns_verification = false

  lifecycle { prevent_destroy = true }
}

resource "google_firebase_hosting_custom_domain" "www" {
  provider              = google-beta
  project               = var.project_id
  site_id               = google_firebase_hosting_site.portfolio.site_id
  custom_domain         = var.www_domain_name
  redirect_target       = var.domain_name
  cert_preference       = "GROUPED"
  wait_dns_verification = false

  lifecycle { prevent_destroy = true }
}

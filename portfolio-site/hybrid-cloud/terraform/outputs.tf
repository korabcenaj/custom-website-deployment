output "backup_bucket" { value = google_storage_bucket.backups.name }
output "backup_service_account" { value = google_service_account.backup.email }
output "firebase_default_url" { value = google_firebase_hosting_site.portfolio.default_url }
output "firebase_apex_dns" {
  value = [for update in google_firebase_hosting_custom_domain.apex.required_dns_updates : {
    desired    = update.desired
    discovered = update.discovered
  }]
}
output "firebase_www_dns" {
  value = [for update in google_firebase_hosting_custom_domain.www.required_dns_updates : {
    desired    = update.desired
    discovered = update.discovered
  }]
}
output "backup_wif_audience" { value = local.backup_wif_audience }
output "registry_service_account" { value = google_service_account.registry.email }

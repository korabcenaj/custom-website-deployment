data "google_project" "current" { project_id = var.project_id }

resource "google_billing_budget" "portfolio" {
  count           = var.billing_account_id == null ? 0 : 1
  provider        = google-beta
  billing_account = var.billing_account_id
  display_name    = "Low-cost portfolio monthly budget"
  amount {
    specified_amount {
      currency_code = var.budget_currency
      units         = tostring(var.monthly_budget)
    }
  }
  budget_filter {
    projects        = ["projects/${data.google_project.current.number}"]
    calendar_period = "MONTH"
  }
  dynamic "threshold_rules" {
    for_each = toset([0.25, 0.5, 0.75, 0.9, 1.0])
    content {
      threshold_percent = threshold_rules.value
      spend_basis       = "CURRENT_SPEND"
    }
  }
  depends_on = [google_project_service.apis]
}

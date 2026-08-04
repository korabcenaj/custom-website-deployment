resource "google_logging_metric" "backup_success" {
  project = var.project_id
  name    = "hybrid_backup_success"
  filter  = "logName=\"projects/${var.project_id}/logs/hybrid-k3s-backup\" AND jsonPayload.status=\"success\""
  metric_descriptor {
    metric_kind = "DELTA"
    value_type  = "INT64"
    unit        = "1"
  }
}

resource "google_logging_metric" "backup_failure" {
  project = var.project_id
  name    = "hybrid_backup_failure"
  filter  = "logName=\"projects/${var.project_id}/logs/hybrid-k3s-backup\" AND jsonPayload.status=\"failure\""
  metric_descriptor {
    metric_kind = "DELTA"
    value_type  = "INT64"
    unit        = "1"
  }
}

resource "google_logging_metric" "backup_size" {
  project         = var.project_id
  name            = "hybrid_backup_size_bytes"
  filter          = "logName=\"projects/${var.project_id}/logs/hybrid-k3s-backup\" AND jsonPayload.status=\"success\""
  value_extractor = "EXTRACT(jsonPayload.backup_size_bytes)"
  metric_descriptor {
    metric_kind = "DELTA"
    value_type  = "DISTRIBUTION"
    unit        = "By"
  }
  bucket_options {
    exponential_buckets {
      num_finite_buckets = 20
      growth_factor      = 2
      scale              = 1024
    }
  }
}

resource "google_monitoring_uptime_check_config" "portfolio" {
  project      = var.project_id
  display_name = "Portfolio HTTPS availability"
  timeout      = "10s"
  period       = "300s"
  http_check {
    path         = "/"
    port         = 443
    use_ssl      = true
    validate_ssl = true
  }
  monitored_resource {
    type = "uptime_url"
    labels = {
      project_id = var.project_id
      host       = var.domain_name
    }
  }
}

resource "google_monitoring_alert_policy" "portfolio_uptime" {
  project      = var.project_id
  display_name = "Portfolio repeated availability failures"
  combiner     = "OR"
  conditions {
    display_name = "HTTPS check failed for ten minutes"
    condition_threshold {
      filter          = "metric.type=\"monitoring.googleapis.com/uptime_check/check_passed\" AND resource.type=\"uptime_url\""
      comparison      = "COMPARISON_LT"
      threshold_value = 1
      duration        = "600s"
      aggregations {
        alignment_period   = "300s"
        per_series_aligner = "ALIGN_FRACTION_TRUE"
      }
    }
  }
  notification_channels = var.notification_channels
}

resource "google_monitoring_alert_policy" "backup_missing" {
  project      = var.project_id
  display_name = "Hybrid backup missing for 23 hours"
  combiner     = "OR"
  conditions {
    display_name = "No successful encrypted backup"
    condition_absent {
      filter   = "metric.type=\"logging.googleapis.com/user/${google_logging_metric.backup_success.name}\" AND resource.type=\"global\""
      duration = "82800s"
      aggregations {
        alignment_period   = "3600s"
        per_series_aligner = "ALIGN_SUM"
      }
    }
  }
  notification_channels = var.notification_channels
}

resource "google_monitoring_alert_policy" "backup_failure" {
  project      = var.project_id
  display_name = "Hybrid backup failure"
  combiner     = "OR"
  conditions {
    display_name = "Backup failure recorded"
    condition_threshold {
      filter          = "metric.type=\"logging.googleapis.com/user/${google_logging_metric.backup_failure.name}\" AND resource.type=\"global\""
      comparison      = "COMPARISON_GT"
      threshold_value = 0
      duration        = "0s"
      aggregations {
        alignment_period   = "300s"
        per_series_aligner = "ALIGN_SUM"
      }
    }
  }
  notification_channels = var.notification_channels
}

resource "google_monitoring_dashboard" "hybrid" {
  project = var.project_id
  dashboard_json = jsonencode({
    displayName = "Hybrid Backup and Static Portfolio"
    mosaicLayout = {
      columns = 12
      tiles = [for idx, item in [
        ["Portfolio uptime", "monitoring.googleapis.com/uptime_check/check_passed", "uptime_url", "ALIGN_FRACTION_TRUE"],
        ["Backup successes", "logging.googleapis.com/user/hybrid_backup_success", "global", "ALIGN_SUM"],
        ["Backup failures", "logging.googleapis.com/user/hybrid_backup_failure", "global", "ALIGN_SUM"],
        ["Encrypted backup size", "logging.googleapis.com/user/hybrid_backup_size_bytes", "global", "ALIGN_MEAN"],
        ] : {
        width  = 6
        height = 4
        xPos   = (idx % 2) * 6
        yPos   = floor(idx / 2) * 4
        widget = {
          title = item[0]
          xyChart = { dataSets = [{ timeSeriesQuery = { timeSeriesFilter = {
            filter      = "metric.type=\"${item[1]}\" resource.type=\"${item[2]}\""
            aggregation = { alignmentPeriod = "300s", perSeriesAligner = item[3] }
          } } }] }
        }
      }]
    }
  })

  # The API injects output-only name/etag and chart defaults into dashboard_json.
  lifecycle { ignore_changes = [dashboard_json] }
}

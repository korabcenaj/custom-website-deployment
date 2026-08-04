variable "project_id" { type = string }
variable "region" {
  type    = string
  default = "europe-west1"
}
variable "owner" {
  type    = string
  default = "korab-cenaj"
}
variable "domain_name" {
  type    = string
  default = "korab.space"
}
variable "www_domain_name" {
  type    = string
  default = "www.korab.space"
}
variable "firebase_site_id" {
  type = string
}
variable "billing_account_id" {
  type     = string
  default  = null
  nullable = true
}
variable "monthly_budget" {
  type    = number
  default = 5
}
variable "budget_currency" {
  type    = string
  default = "PLN"
}
variable "notification_channels" {
  type    = list(string)
  default = []
}

locals {
  labels = {
    environment = "portfolio"
    project     = "hybrid-cloud"
    managed-by  = "terraform"
    owner       = var.owner
    cost-center = "portfolio"
  }
}

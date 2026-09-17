# Environments

Development, Testing, Staging and Production must remain separated for credentials, databases, providers, domains, analytics and logs.

Secrets belong in environment/secret management, never committed frontend code.

A release may advance only with evidence from the target environment. Missing or unavailable external-provider credentials are recorded as `blocked`, never as successful execution.

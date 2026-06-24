Demo story

Setting the scene
You are an enterprise. To do business, you need your customers' personally identifiable information — their name, age, contact details, and more. You collect this data in the course of serving them, and you store it on your side.
You don’t do everything in-house. To promote your policies, you rely on an outsourced marketing agency that sends promotional material to your customers on your behalf. To do that, the agency needs access to some of the same customer data you hold.
That arrangement is exactly what data-protection regulation cares about. Under DPDP, you are the Data Fiduciary (you decide why and how the data is used), the marketing agency is a Data Processor acting on your instructions, and your customer is the Data Principal — the person the data is about, who has rights over it.
So the question this demo answers is: as that enterprise, how do you collect this data with proper consent, keep your marketing partner in line with that consent, and honour your customers' rights — to see, correct, complain about, withdraw, and erase their data — throughout its lifecycle? WSO2 Consent Management is what makes that possible.
For the walkthrough that follows, we'll make this concrete using an insurance provider as our example enterprise — but the same model applies to any organisation that collects and processes customer data.
The two portals
[A] Org Insurance Portal — a custom application built by the insurance organisation (mocked for this demo). Submit and track quotation requests, view status, and download received quotations. 
[B] One-Stop Consent Portal — provided by WSO2. View and manage consents (own + delegated), view and update PII, file grievances, revoke consent, and delete the account. Includes an Admin / DPO and end user’s view. 

Scene 0 — Admin configuration 
WSO2 provides an admin view for the organisation’s administrators via the One-Stop Consent Portal.
This is the place where admins can configure and govern how customer personal data is handled. From here the admin defines the data elements (the PIIs) and the consent purposes. 
The REST API calls shown on screen are what the portal does underneath. 
Admins can also,
Admin also registers the data protection officers (DPO) contacts for the grievance redressal system to send emails.
Admin also registers the Data processors, in this case the marketing agency who sends the marketing information to the end users.
Admin adds their notification callback URL to the system so whenever consent status is changed or account is deleted, WSO2 will send a callback event to the Data processors.
Data fiduciaries and data processors have to have a proper legal agreement to handle PIIs.

Scene 1 — Consent capture at quotation 

A customer visits the website and clicks Get Quote. They fill in the form — name, age, email — with an optional tick-box to also receive marketing emails, and a slider to set how long the consent stays valid. When they submit, the system creates the consent record(s) and stores them in the Consent Manager.
The consent page clearly shows the DPO’s contact details and a link to the one-stop portal where the customer can later manage their data and exercise their rights.
How PII is stored: the data is kept as user claims, or in the Customer Data Service (CDS) for visitors who don’t yet have an account.
In all cases data is encrypted both in transit (TLS) and at rest, and can be hosted inside or outside the country to meet local data-residency rules.

Scene 2 – Delegated consent (guardian for a minor)
We step out of the insurance story briefly to show a separate capability, because guardian-for-minor consent fits some services more naturally than an insurance quote. 
Example use case: a child wants to sign up for an online learning platform. The same WSO2 delegated-consent flow applies to any service where a minor’s data is processed. The steps are:
The child starts the sign-up. Because they enter an age below 18, the system recognises them as a minor and will not let them give consent on their own.
Instead, the form asks for a parent or guardian’s contact details (email).
The system puts the minor’s onboarding on hold and sends a notification to the parent or guardian asking them to approve processing the child’s data.
The parent or guardian opens [B] the One-Stop Consent Portal (signing in first if they don’t have an account) and sees a pending consent request: the organisation needs their approval to process their child’s data.
Once the parent approves, the child is notified by email and can now create an account and continue.
From then on the child has limited permissions — the parent or guardian holds the right to manage and change the consent.
Scene 4 – Organization-Owned Insurance Portal
Until now the consent from Scene 1 was captured against an unauthenticated visitor and held the data in the CDS (customer data service). Signing up here is what links that earlier consent to a real account.
Once the customer submits the quotation request they will receive an email which will guide on how to sign up for the insurance organisation. 
Users can authenticate to the portal to submit and track insurance quotation requests, view the status of those requests, and access or download the quotations received from insurance providers. 
This is a custom application developed by the organization to provide insurance-related services to its customers.
Scene 5 — The One‑Stop Consent Portal
This is the WSO2 provided consent portal - SSO with the Organization’s portals through WSO2 Identity Platform.
The portal first surfaces their active consents.
The portal has 2 types of UIs,
Admin and Data protection officer view
Can view consents of the organisations, manage them.
Can view the complaints submitted by the end users and mark them as resolved.
Basically a support portal for concerns regarding shared data elements.
Customer view
The customer can view his or her own consents as well as delegated consents.
Files a complaint or concern regarding the data shared.
Once the request is submitted, it’s required to send an email notification to the DPO of the org as well.
This grievance request tracked against a visible 90‑day clock.
Manage the consents and PIIs. (view and update)
Scene 6 — Consent revocation
The customer revokes a consent from the One-Stop Consent Portal. The Revoke API is called and the consent’s status changes to REVOKED. 
From that moment, the organisation is no longer allowed to use the customer’s data for that purpose
Ex : Revoking the marketing consent means the customer should stop receiving promotional emails.
How the Data processors (marketing agency) finds out : When a consent’s status changes to revoke, the system will publish an event. 
Data processors are subscribed to that topic with their callback URL, which they registered back in Scene 0. 
So the moment consent is withdrawn, they receive the event automatically and are responsible for halting processing and deleting the PII they hold.
This should be a legal obligation that comes from the data-processing agreement between Data fiduciaries and data processors.
Scene 7 — Right to erasure 
The customer chooses to delete their account with the Data fiduciary. To do that, the customer will log in to the onestop portal and choose to delete the account.
This will trigger a user anonymization process, which will internally
Delete the User from WSO2 system.
Anonymize the PIIs using the forget-me tool.
Invoking the REST API to anonymize the consent records.
Also these tasks publish an event so that the Data processors also get notified regarding the account deletion to remove the PIIs from their system.
Scene 8 — Audit, retention & purging
In the admin view of the One-Stop Consent Portal every consent has an immutable history,
A record of every change made to it: when it was created, modified, expired, or withdrawn. 
This history cannot be altered, so it can be used to audit what happened and to investigate any suspected data breach.
Organisations don’t keep data forever. The solution supports configurable purging of consent data, set to match the organisation’s own retention policy.
A common rule is the inactivity trigger: when an account has had no activity for 1 to 3 years, its data should be erased. This trigger is run by an external system, which then calls WSO2’s deletion APIs to do the actual clean-up.


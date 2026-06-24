
Demo : Audio script

## Intro

Hello, and welcome to this demonstration of how WSO2 Consent Management can be utilized to support compliance with the DPDP Act.

In this demo, we'll follow a life insurance provider as it manages customer consent across its whole lifecycle — from configuring consent purposes, to capturing consent at the point of a quotation, to honouring the Data Principal's rights to revoke and to erase their data. Along the way you'll see how the provider keeps an outsourced marketing partner in line with that consent.

Before we begin, a quick note on roles. Throughout this demo, the insurance provider is the **Data Fiduciary** — it decides how customer data is used. The marketing agency acting on its behalf is the **Data Processor**. And the customer is the **Data Principal** — the person the data is about, with rights over it.

---

## Scene 0 — Admin configuration

*[On screen: admin view of the One-Stop Consent Portal; REST API calls and responses.]*

Before any consent can be collected, let's look at how the system is configured. WSO2 provides an admin view inside the One-Stop Consent Portal, where an administrator of the insurance provider configures and governs how customer data is handled.

Here, the administrator defines the **data elements** — the individual pieces of personal data being collected — and the **consent purposes** they belong to. Notice the REST API invocations displayed on screen. This is the call that creates the consent elements, along with its response. And similarly, this is the request used to create the consent purposes — here, generating a customized insurance policy, and receiving marketing via email.

Defining these upfront is what lets the rest of the system understand, later on, exactly what data may be processed and for which purpose.

The administrator also registers a few things the demo will rely on: the contact details of the **Data Protection Officer**, who handles grievances; the **data processor** — in our case, the marketing agency; and a **callback URL** for that processor, so that whenever a consent changes or an account is deleted, WSO2 can notify them automatically. Underpinning this is a legal data-processing agreement between the fiduciary and the processor that governs how the data may be handled.

---

## Scene 1 — Consent capture at quotation

*[On screen: insurer's website → "Get Quote" form; then the consent-creation REST call and response.]*

Now let's follow a customer visiting the insurance provider's website. The customer clicks the **Get Quote** button, which opens the quotation form.

Notice the data being collected — name, age, and email address. These are the data elements we configured a moment ago. From a consent perspective, this flow contains two distinct purposes: obtaining consent to process personal data in order to generate the insurance quotation, and, optionally, consent to receive marketing communications by email.

You'll see the form states the exact reason each piece of information is collected, an optional marketing-consent selection, and, at the bottom, a slider for how long the consent remains valid — all fully customizable to the business. The page also clearly shows the DPO's contact details and a link to the portal where the customer can manage their data later.

Once the form is submitted, observe the REST API invocation sent to the Consent Management service to create the consent record. The validity period and the associated purposes are sent in the payload, along with the user information. Notice the response contains a newly generated consent identifier, which can later be used to retrieve, manage, or revoke the consent.

A note on storage: at this stage the customer doesn't yet have an account, so their data is held in the Customer Data Service. In all cases data is encrypted both in transit and at rest, and can be hosted inside or outside the country to meet local data-residency requirements.

---

## Scene 2 — Delegated consent (guardian for a minor)

*[On screen: a different service — an online learning sign-up — to signal this is a side capability.]*

Let's step out of the insurance story briefly to show a related capability: **delegated consent**, where a guardian gives consent on behalf of a minor. Picture a different kind of service — a child signing up for an online learning platform.

The child begins the sign-up, but because the age entered is under eighteen, the system recognises them as a minor and will not let them consent on their own. Instead, it asks for a parent or guardian's email and places the child's onboarding on hold.

The guardian then opens the One-Stop Consent Portal, signs in, and finds a pending request asking them to approve processing their child's data. Once they approve, the child is notified by email and can continue. From this point on, the child has only limited permissions — it is the guardian who manages and changes the consent.

---

## Scene 4 — Organisation-owned insurance portal

*[On screen: status email → sign-up → insurer's own portal showing quotation status; consent-retrieval REST call.]*

Back to our customer. After submitting the quotation request, they receive an email with a link to check its status. The link directs them to the insurance provider's own portal, where they create an account. Until now their consent was captured as an unauthenticated visitor, with the data held in the Customer Data Service — signing up here is what links that earlier consent to a real account.

Upon login, the application queries the Consent Manager to retrieve the consent records associated with the customer. Observe the REST API request and the filters used — including the userId and the purpose name. Since an active consent exists for generating the insurance quotation, the application is authorized to proceed and display the quotation status. In the same way, before sending any marketing communication, the application can first check that an active consent exists for that marketing purpose.

This portal is the insurer's own application, built to let customers submit and track quotation requests and download the quotes they receive. It's separate from the consent portal we'll look at next.

---

## Scene 5 — The One-Stop Consent Portal

*[On screen: single sign-on into Portal B; then the Admin/DPO view and the Customer view.]*

This is the **One-Stop Consent Portal**, provided by WSO2. Through single sign-on with the WSO2 Identity Platform, the customer moves between the insurer's portal and this one with a single login. On arrival, the portal surfaces their active consents.

The portal offers two views. In the **admin and Data Protection Officer view**, the organisation can see and manage all of its consents, and can view the complaints submitted by customers and mark them as resolved — in effect, a support desk for any concern about the data being shared.

In the **customer view**, the Data Principal can see their own consents, along with any delegated consents they manage. They can file a complaint about how their data is being used; when they do, an email notification is sent to the organisation's DPO, and the request is tracked against a visible ninety-day clock. From here the customer can also view and update their consents and their personal data directly.

---

## Scene 6 — Consent revocation

*[On screen: customer revokes a consent → Revoke API → status REVOKED → event fires to the marketing agency.]*

Now let's say the customer decides to withdraw a consent. From the portal, they select the option to revoke it. Once they confirm, the Consent Manager **Revoke API** is invoked, and the consent's status is updated to **REVOKED**. From that moment, the organisation is no longer authorized to process the customer's data for that purpose — revoke the marketing consent, for example, and promotional emails must stop.

But how does the outside marketing agency learn of this? The moment the status changes, the system publishes an event. The agency is subscribed to that event through the callback URL it registered earlier, so it's notified automatically — and is now responsible for halting processing and deleting the data it holds. That obligation comes from the data-processing agreement between the two parties; WSO2's role is to make sure the agency is told the instant consent is withdrawn.

---

## Scene 7 — Right to erasure

*[On screen: customer deletes account → anonymization steps → event notifies the processor.]*

Finally, let's demonstrate the Data Principal's strongest right — the **right to erasure**. From the portal, the customer selects Delete Account and confirms.

This triggers an anonymization process. The user is removed from the WSO2 system, their personal data is anonymized using the forget-me tool, and the consent records are anonymized through a REST API call. Note that the consent records are anonymized rather than destroyed, so the audit history remains intact, while the customer can no longer be identified from it. For this demo the records are shown in a readable format; in a real system they're stored encrypted for security and compliance.

The same kind of event is published here too, so the marketing agency is notified of the deletion and removes the customer's data on its side as well.

---

## Scene 8 — Audit, retention and purging

*[On screen: admin view showing immutable consent history; then retention/purging configuration.]*

One last piece keeps all of this trustworthy. In the admin view, every consent carries an **immutable history** — a record of when it was created, modified, expired, or withdrawn. Because this history can't be altered, it provides a reliable trail for audits and for investigating any suspected data breach.

And because organisations shouldn't hold data forever, the solution supports **configurable purging**, set to match the organisation's own retention policy. A common rule is the inactivity trigger: when an account has had no activity for one to three years, its data should be erased. This is run by an external system that calls WSO2's deletion APIs to perform the actual cleanup — a step we describe here rather than show, since it plays out over months or years.

---

## Outro

That brings us to the end of our walkthrough. From configuring purposes, to capturing consent at the point of a quote, to honouring the customer's rights to revoke and erase — and keeping an outsourced partner in step throughout — this demonstration shows how WSO2 Consent Management can be used to support the consent-management requirements of the DPDP Act. Thank you for watching.


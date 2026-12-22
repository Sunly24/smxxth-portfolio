# Contact

Contact lets a visitor read the email address and fill a message form. Sending posts to Web3Forms.

## Sub-features

- `contact-email` shows the mailto link for the profile email.
- `contact-fill` accepts Name, Email, and Message.
- `contact-send` submits the form and shows a status message.

## How to get to it (user POV)

- Choose `Contact` in the header, or scroll to the Contact section.
- Choose the email link to open a mail client.
- Fill `Name`, `Email`, and `Message`, then choose `Send message`.

## Driving it with the browser

Preconditions:

- `control-portfolio doctor` reports `ok`.

- **Open Contact.** Choose `Contact`. The Contact heading and the profile email link are visible.
- **Fill the form.** Enter a name, an email, and a message. The three fields show those values.
- **Send.** Choose `Send message` only when the run is allowed to deliver a real message. The status text then reports success or an error. A missing `NEXT_PUBLIC_WEB3FORMS_KEY` shows `Missing form key`.
- **Proof.** Save a screenshot of the filled form. If send was exercised, also save the status text.

## Gotchas

- Submit sends a real message through Web3Forms. A normal verification run fills the form and does not submit.
- The status line is the send result. A filled form alone does not prove delivery.
- Name and Email sit on one row only from 480px wide. Both fields stay labeled at every width.

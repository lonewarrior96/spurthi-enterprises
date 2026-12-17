# Setting up the enquiry form

This guide connects the website quote form to a Google Sheet and to the Spurthi Gmail inbox. It takes about 15 minutes. No programming knowledge is needed. Use a computer, not a phone.

Until this is done, the quote form still works: after the visitor presses "Send enquiry" it opens WhatsApp with the details filled in.

## What you will need

- The Spurthi Gmail account (spurthienterprises3v@gmail.com), signed in.
- The file `Code.gs` in this folder.
- The file `assets/site.js` of the website, and someone to publish the website again after one small change (step 6).

## Step 1. Create the Google Sheet

1. Open https://sheets.google.com while signed in to the Spurthi Gmail account.
2. Click **Blank spreadsheet**.
3. Click the title "Untitled spreadsheet" at the top left and rename it to `Spurthi Enquiries`.
4. At the bottom left, rename the first tab "Sheet1" to `Enquiries` (right-click the tab, choose **Rename**). The spelling and capital E must match exactly.

## Step 2. Open the script editor

1. In the sheet, click **Extensions**, then **Apps Script**.
2. A new tab opens with a file called `Code.gs` and a few lines of sample code.

## Step 3. Paste the script

1. Click inside the code area and press Ctrl+A (Command+A on a Mac) to select everything.
2. Press Delete.
3. Open the `Code.gs` file from this folder in any text editor, select all, copy, and paste it into the code area.
4. Click the disk icon (**Save project**), or press Ctrl+S.
5. The script was opened from inside the sheet, so leave the `SHEET_ID` line empty. If you made the script in another way, open the sheet, copy the long code between `/d/` and `/edit` in its web address, and paste it between the quotes on the `SHEET_ID` line.

## Step 4. Deploy as a web app

1. Click the blue **Deploy** button at the top right, then **New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Fill in:
   - Description: `Quote form`
   - Execute as: **Me** (spurthienterprises3v@gmail.com)
   - Who has access: **Anyone**
4. Click **Deploy**.
5. Google asks for permission. Click **Authorize access**, choose the Spurthi account, and if you see "Google hasn't verified this app", click **Advanced**, then **Go to (project name) (unsafe)**, then **Allow**. This is normal for a script you wrote yourself. The script needs permission to edit the sheet and send email.
6. Copy the **Web app URL**. It starts with `https://script.google.com/macros/s/` and ends with `/exec`. Keep it safe. Anyone with this URL can send an enquiry, which is how the website works.

## Step 5. Test the script on its own

1. Paste the URL into a new browser tab. You should see the text `Spurthi enquiry form is running`.
2. If you see a Google sign-in page or an error, go back to step 4 and check that "Who has access" is set to **Anyone**.

## Step 6. Connect the website

1. In the website files, open `assets/site.js` in a text editor.
2. Near the top, find the line `APPS_SCRIPT_URL: '',`.
3. Paste the web app URL between the two quote marks, so it reads `APPS_SCRIPT_URL: 'https://script.google.com/macros/s/.../exec',`.
4. Save the file and publish the website again.

## Step 7. Test the whole flow

1. Open the website, go to **Request a quote**, wait a few seconds, fill in the form with test details (use your own phone number) and press **Send enquiry**.
2. A confirmation appears with a **Continue on WhatsApp** button.
3. Open the `Enquiries` tab of the sheet. A new row should appear within a few seconds.
4. Check the Gmail inbox for an email titled "New quote enquiry". If the visitor gave an email address, pressing Reply in Gmail writes to that address.
5. Delete the test row from the sheet.

## Changing the script later

Saving the script does not change the live form. After any edit to the code:

1. Click **Deploy**, then **Manage deployments**.
2. Click the pencil icon next to the deployment.
3. Under **Version**, choose **New version**, then click **Deploy**.

The web app URL stays the same, so the website does not need to change.

## Good to know

- The sheet row is saved first and the email is sent second, so an enquiry is not lost if the email fails.
- A free Gmail account can send about 100 emails a day through a script. This is far more than the expected number of enquiries.
- The form has two protections against robots: a hidden field and a minimum time to fill the form. Genuine visitors do not notice them.
- The sheet belongs to the Spurthi account. To share it, use the **Share** button at the top right of the sheet.
- To record enquiries from other sources (phone, WhatsApp, IndiaMART), add rows by hand and write the source in the `Source` column.

## Visitor counts

The same script also counts visits. The website sends one small message per page opened and per WhatsApp, call or email click. The script adds 1 to a row in a sheet tab called **Counts** (Day, Event, Page, Source, Device, Count). It stores no cookies, no IP address and nothing about the visitor.

- **Source** is where the visit came from: `qr` (the printed card QR), `nfc` (an NFC tag), `google`, `whatsapp`, `linkedin`, `justdial`, `indiamart`, `other-site`, `internal` (a click inside the site) or `direct` (typed or no referrer).
- To tag a new channel, add `?src=name` to the link, for example `https://spurthienterprises.in/card/?src=nfc` on an NFC tag or `?src=flyer` on a printed flyer. The tag is removed from the address bar after it is read, so shared links do not carry it.
- **Device** is `phone`, `tablet` or `computer`.
- If an older Counts tab exists with only 4 columns, rename or delete it before deploying, so the new 6-column tab is created. Counting only runs on spurthienterprises.in, so local previews are not counted.

After changing `Code.gs`, deploy a new version (steps above under "Manage deployments"), so the web app URL stays the same.

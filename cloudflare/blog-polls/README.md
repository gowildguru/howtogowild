# HowToGoWild blog polls

The standalone Cloudflare Worker **howtogowild-blog-polls** uses the separate D1 database of the same name, binding `POLL_DB`. The original flight/seat tracker is untouched. The deployed endpoint is `https://howtogowild-blog-polls.jacob-brown-6700.workers.dev/polls/{poll-id}`.

## Add a future poll
1. Open the D1 database's Console in Cloudflare. Insert each option using a new stable poll ID and option IDs:
   ```sql
   INSERT INTO poll_options(poll_id,option_id,label,position) VALUES
   ('unique-article-poll','a','First option',1),
   ('unique-article-poll','b','Second option',2);
   ```
2. Include the existing stylesheet and script in a blog page (paths relative to blog pages):
   ```html
   <link rel="stylesheet" href="../blog-polls.css?v=1">
   <script src="../blog-polls.js?v=1" defer></script>
   ```
3. Add the poll near the article footer:
   ```html
   <section class="blog-poll" data-poll-id="unique-article-poll" aria-labelledby="poll-title">
     <h2 id="poll-title">Your poll question?</h2>
     <div data-poll-content><p class="blog-poll-status">Loading poll…</p><noscript>Enable JavaScript to vote.</noscript></div>
   </section>
   ```
   Use unique heading IDs if a page has multiple polls. Options load from D1.
4. Check the GET endpoint returns the new options and zero totals before publishing.

## Behavior
Votes use a random per-poll browser UUID, not an account or an IP stored in the polling database. The database's unique key prevents repeat votes from the same token; an atomic trigger updates totals once per insert. Results are percentages after voting; refresh results to see the latest aggregate. Clearing local storage, private browsing or changing devices permits another vote; this is a casual, non-binding poll, not a secured election. The API restricts browser origins to HowToGoWild but origin checks are not strong bot protection. Cloudflare's normal request logging and free-tier limits apply. The UI handles API failures and retries without claiming a vote was accepted.

`worker.js` is the dashboard Worker's source; `schema.sql` is the initial migration. The Worker is managed through Cloudflare dashboard, not deployed automatically by this repository.

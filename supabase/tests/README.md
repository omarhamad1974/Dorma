# Database checks (local, by hand)

Plain SQL scripts that walk through the role and client rules on a throwaway Postgres 16 database.
They are not run by CI (the Supabase workflow already applies every migration on a fresh database).

```sh
createdb t && psql -d t -f supabase/tests/stub.sql      # stand-ins for Supabase's auth and storage schemas
for f in supabase/migrations/*.sql; do psql -d t -f "$f"; done
psql -d t -f supabase/tests/roles.sql                    # editors, library helper, viewer, owner, disabled account
psql -d t -f supabase/tests/clients.sql                  # client sign-ins, private presentations, lockout
psql -d t -f supabase/tests/wishlists.sql                # wish lists from the shop and from other sites
psql -d t -f supabase/tests/catalogues.sql               # catalogue client links: selections checked against the copy sent
psql -d t -f supabase/tests/pipeline.sql                 # campaign tags, visit counts, results, deals (0026)
psql -d t -f supabase/tests/printforms.sql               # print prices: private rates, quotes, forged prices dropped (0028), the rules of the day (0035)
psql -d t -f supabase/tests/socialpost.sql               # Post now: the Buffer key is out of reach, an entry goes out once (0029)
psql -d t -f supabase/tests/dish.sql                     # Dish of the Day: one plate per task, roles, guest links (0031)
psql -d t -f supabase/tests/printcosts.sql              # print costs: the owner and roles with the area only (0034)
psql -d t -f supabase/tests/contentplan.sql              # content plan: the Social area only, approving needs Publish (0036)
psql -d t -f supabase/tests/dormax.sql                   # Dorma X: saved, never published, never deleted (0037)
psql -d t -f supabase/tests/socialsites.sql              # Social on every site: one plan each (0039)
```

Each step prints its label and the result; the expected refusals show as `ERROR: not allowed: …`.

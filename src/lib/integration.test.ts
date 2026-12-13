import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { Pool } from "pg";

const DATABASE_URL = process.env.DATABASE_URL;

describe(
  "PostgreSQL integration",
  { skip: !DATABASE_URL ? "DATABASE_URL not set" : false },
  () => {
    let pool: Pool;

    before(async () => {
      pool = new Pool({ connectionString: DATABASE_URL });
    });

    after(async () => {
      await pool.end();
    });

    it("has all migrated tables in public schema", async () => {
      const res = await pool.query<{ table_name: string }>(
        `SELECT table_name FROM information_schema.tables
         WHERE table_schema = 'public'
         ORDER BY table_name;`,
      );
      const names = new Set(res.rows.map((r) => r.table_name));
      for (const expected of [
        "users",
        "sessions",
        "houses",
        "house_members",
        "meetups",
        "meetup_participants",
        "meetup_messages",
        "partners",
        "__drizzle_migrations",
      ]) {
        assert.equal(names.has(expected), true, `Missing table: ${expected}`);
      }
      assert.equal(names.has("sparks"), false);
      assert.equal(names.has("availabilities"), false);
    });

    it("persists a Meetup, participant join, and icebreaker message round-trip", async () => {
      const testHouseId = `itest-house-${randomUUID().slice(0, 6)}`;
      const testMemberId = `itest-mem-${randomUUID().slice(0, 6)}`;
      const testMeetupId = `itest-mtp-${randomUUID().slice(0, 6)}`;

      await pool.query(
        `INSERT INTO houses (id, name, neighborhood, city, atmosphere, energy_class, invite_code)
         VALUES ($1, 'Integration House', 'Ixelles, Brussels', 'Brussels', 'Lively', 'B', $2);`,
        [testHouseId, `IT-${randomUUID().slice(0, 6).toUpperCase()}`],
      );

      await pool.query(
        `INSERT INTO house_members (id, house_id, name, room, avatar_initials, interests, want_to_try, availability, opted_in_this_weekend, weekend_note, social_scope)
         VALUES ($1, $2, 'Test Resident', 'Room 1', 'TR', '["Running"]'::jsonb, '["Padel"]'::jsonb, '["sat_morn"]'::jsonb, true, 'Free Saturday!', 'house_only');`,
        [testMemberId, testHouseId],
      );

      await pool.query(
        `INSERT INTO meetups (id, city, house_id, title, activity_tag, cohabs_category, description, time_slot, scheduled_label, location, min_participants, max_participants, status, origin, created_by_member_id, finalized_plan)
         VALUES ($1, 'Brussels', $2, 'Integration Test 5K', 'Running', 'Move', 'Test meetup', 'sat_morn', 'Sat 10:00', 'Front Door', 2, 4, 'suggested', 'auto_match', $3, 'Meet at 10:00 sharp');`,
        [testMeetupId, testHouseId, testMemberId],
      );

      await pool.query(
        `INSERT INTO meetup_participants (meetup_id, member_id, status, commitment_status)
         VALUES ($1, $2, 'joined', 'locked_in');`,
        [testMeetupId, testMemberId],
      );

      await pool.query(
        `INSERT INTO meetup_messages (meetup_id, member_id, member_name, body)
         VALUES ($1, $2, 'Test Resident', 'See you at 10:00!');`,
        [testMeetupId, testMemberId],
      );

      const msgRes = await pool.query<{ body: string }>(
        `SELECT body FROM meetup_messages WHERE meetup_id = $1;`,
        [testMeetupId],
      );
      assert.equal(msgRes.rows[0]?.body, "See you at 10:00!");

      await pool.query(`DELETE FROM meetups WHERE id = $1;`, [testMeetupId]);
      await pool.query(`DELETE FROM house_members WHERE id = $1;`, [
        testMemberId,
      ]);
      await pool.query(`DELETE FROM houses WHERE id = $1;`, [testHouseId]);
    });

    it("supports v0.11.0 renamed meetups, partners, lease metrics, social_scopes, and global_virtual columns", async () => {
      const testHouseId = `itest-v110-h-${randomUUID().slice(0, 6)}`;
      const testMemberId = `itest-v110-m-${randomUUID().slice(0, 6)}`;
      const testMeetupId = `itest-v110-s-${randomUUID().slice(0, 6)}`;
      const testPartnerId = `itest-v110-p-${randomUUID().slice(0, 6)}`;

      await pool.query(
        `INSERT INTO houses (id, name, neighborhood, city, atmosphere, energy_class, invite_code)
         VALUES ($1, 'Integration Global House', 'Flagey, Brussels', 'Brussels', 'Cosy', 'B', $2);`,
        [testHouseId, `IT9-${randomUUID().slice(0, 5).toUpperCase()}`],
      );

      await pool.query(
        `INSERT INTO house_members (
           id, house_id, name, room, avatar_initials, club_names, lease_end_date, stay_months,
           weekly_suggestion_cap, notification_delivery, quiet_hours_start, quiet_hours_end,
           availability, social_scopes, preferred_time_window, budget_pref, group_size_prefs
         ) VALUES (
           $1, $2, 'Maya Global', 'Room 4', 'MG', '["Run Club", "Supper Club"]'::jsonb,
           '2027-01-15', 11.5, 4, 'instant', '22:30', '08:30',
           '["fri_eve","sat_morn"]'::jsonb, '["house_only","city"]'::jsonb, '18:30-22:00',
           'up_to_15', '["buddy","small"]'::jsonb
         );`,
        [testMemberId, testHouseId],
      );

      await pool.query(
        `INSERT INTO partners (id, name, category, city, offer_headline, description, is_featured_sponsor)
         VALUES ($1, 'Tero Padel Test', 'Sport', 'Brussels', 'Discounted Court', 'Partner test', false);`,
        [testPartnerId],
      );

      await pool.query(
        `INSERT INTO meetups (
           id, city, house_id, title, activity_tag, cohabs_category, description, time_slot,
           scheduled_label, location, min_participants, max_participants, status, origin,
           created_by_member_id, scope, video_link, partner_perk_id, estimated_cost_eur, ai_why_matched
         ) VALUES (
           $1, 'Global', $2, 'Virtual Design Trivia', 'Trivia', 'Connect', 'Cross-city video call',
           'sun_aft', 'Sun 16:00', 'Global Video Room', 3, 8, 'suggested', 'auto_match',
           $3, 'global_virtual', 'https://meet.jit.si/cohabs-test-room', $4, 12, 'Matched on Design + Sunday slot'
         );`,
        [testMeetupId, testHouseId, testMemberId, testPartnerId],
      );

      const meetupRes = await pool.query<{
        scope: string;
        video_link: string;
        estimated_cost_eur: number;
      }>(
        `SELECT scope, video_link, estimated_cost_eur FROM meetups WHERE id = $1;`,
        [testMeetupId],
      );
      assert.equal(meetupRes.rows[0]?.scope, "global_virtual");
      assert.match(meetupRes.rows[0]?.video_link ?? "", /^https:\/\/meet\.jit\.si\//);
      assert.equal(meetupRes.rows[0]?.estimated_cost_eur, 12);

      const backfillJson = JSON.stringify([
        {
          id: testMemberId,
          club_names: ["Run Club", "Book Club"],
          move_in_date: "2026-01-10",
          move_out_date: null,
          lease_end_date: "2027-01-10",
          stay_months: 12.0,
          events_attended_count: 6,
        },
      ]);
      await pool.query(
        `UPDATE house_members AS hm
         SET
           club_names = COALESCE(v.club_names, '[]'::jsonb),
           move_in_date = v.move_in_date,
           move_out_date = v.move_out_date,
           lease_end_date = v.lease_end_date,
           stay_months = COALESCE(v.stay_months, 6),
           events_attended_count = COALESCE(v.events_attended_count, 0)
         FROM jsonb_to_recordset($1::jsonb) AS v(
           id text,
           club_names jsonb,
           move_in_date text,
           move_out_date text,
           lease_end_date text,
           stay_months double precision,
           events_attended_count integer
         )
         WHERE hm.id = v.id AND hm.user_id IS NULL;`,
        [backfillJson],
      );
      const memberRes = await pool.query<{
        stay_months: number;
        events_attended_count: number;
        social_scopes: string[];
        preferred_time_window: string;
        availability: string[];
        budget_pref: string;
        group_size_prefs: string[];
      }>(
        `SELECT stay_months, events_attended_count, social_scopes, preferred_time_window, availability, budget_pref, group_size_prefs
         FROM house_members WHERE id = $1;`,
        [testMemberId],
      );
      assert.equal(memberRes.rows[0]?.stay_months, 12);
      assert.equal(memberRes.rows[0]?.events_attended_count, 6);
      assert.deepEqual(memberRes.rows[0]?.social_scopes, ["house_only", "city"]);
      assert.equal(memberRes.rows[0]?.preferred_time_window, "18:30-22:00");
      assert.ok((memberRes.rows[0]?.availability?.length ?? 0) >= 1);
      assert.equal(memberRes.rows[0]?.budget_pref, "up_to_15");
      assert.deepEqual(memberRes.rows[0]?.group_size_prefs, ["buddy", "small"]);

      await pool.query(`DELETE FROM meetups WHERE id = $1;`, [testMeetupId]);
      await pool.query(`DELETE FROM partners WHERE id = $1;`, [testPartnerId]);
      await pool.query(`DELETE FROM house_members WHERE id = $1;`, [testMemberId]);
      await pool.query(`DELETE FROM houses WHERE id = $1;`, [testHouseId]);
    });

    it("deletes a user cleanly: cascades sessions, removes synthetic member profile, and unlinks seeded resident", async () => {
      const targetUserId = randomUUID();
      const targetPrefix = targetUserId.slice(0, 8);
      const testHouseId = `itest-del-h-${randomUUID().slice(0, 6)}`;
      const syntheticMemberId = `cm-${targetPrefix}-${testHouseId.slice(0, 6)}`;
      const seededMemberId = `itest-seeded-${randomUUID().slice(0, 6)}`;
      const testMeetupId = `itest-del-mtp-${randomUUID().slice(0, 6)}`;
      const sessionTokenHash = `itest-tok-${randomUUID()}`;

      await pool.query(
        `INSERT INTO houses (id, name, neighborhood, city, atmosphere, energy_class, invite_code)
         VALUES ($1, 'Integration Delete House', 'Flagey, Brussels', 'Brussels', 'Cosy', 'B', $2);`,
        [testHouseId, `ITDEL-${randomUUID().slice(0, 5).toUpperCase()}`],
      );

      await pool.query(
        `INSERT INTO users (id, name, email, password_hash, role)
         VALUES ($1, 'Removable Resident', $2, 'scrypt:dummy', 'member');`,
        [targetUserId, `remove-${targetPrefix}@example.com`],
      );

      await pool.query(
        `INSERT INTO sessions (token_hash, user_id, expires_at)
         VALUES ($1, $2, NOW() + interval '1 day');`,
        [sessionTokenHash, targetUserId],
      );

      await pool.query(
        `INSERT INTO house_members (id, house_id, user_id, name, room, avatar_initials)
         VALUES
           ($1, $3, $4, 'Removable Resident', 'Room 1', 'RR'),
           ($2, $3, $4, 'Seeded Linked Resident', 'Room 2', 'SL');`,
        [syntheticMemberId, seededMemberId, testHouseId, targetUserId],
      );

      await pool.query(
        `INSERT INTO meetups (
           id, city, house_id, title, activity_tag, cohabs_category, description, time_slot,
           scheduled_label, location, created_by_member_id
         ) VALUES (
           $1, 'Brussels', $2, 'Delete Cleanup Coffee', 'Coffee', 'Connect', 'Cleanup test',
           'sat_morn', 'Sat 10:00', 'Flagey Lounge', $3
         );`,
        [testMeetupId, testHouseId, seededMemberId],
      );

      await pool.query(
        `INSERT INTO meetup_participants (meetup_id, member_id, status)
         VALUES ($1, $2, 'joined');`,
        [testMeetupId, syntheticMemberId],
      );

      await pool.query(`DELETE FROM house_members WHERE id = $1;`, [
        syntheticMemberId,
      ]);
      await pool.query(
        `UPDATE house_members SET user_id = NULL, updated_at = NOW() WHERE id = $1;`,
        [seededMemberId],
      );
      await pool.query(`DELETE FROM users WHERE id = $1;`, [targetUserId]);

      const [userRes, sessionRes, syntheticRes, seededRes, partRes] =
        await Promise.all([
          pool.query(`SELECT id FROM users WHERE id = $1;`, [targetUserId]),
          pool.query(`SELECT id FROM sessions WHERE user_id = $1;`, [
            targetUserId,
          ]),
          pool.query(`SELECT id FROM house_members WHERE id = $1;`, [
            syntheticMemberId,
          ]),
          pool.query<{ id: string; user_id: string | null }>(
            `SELECT id, user_id FROM house_members WHERE id = $1;`,
            [seededMemberId],
          ),
          pool.query(
            `SELECT id FROM meetup_participants WHERE member_id = $1;`,
            [syntheticMemberId],
          ),
        ]);

      assert.equal(userRes.rows.length, 0);
      assert.equal(sessionRes.rows.length, 0);
      assert.equal(syntheticRes.rows.length, 0);
      assert.equal(partRes.rows.length, 0);
      assert.equal(seededRes.rows.length, 1);
      assert.equal(seededRes.rows[0]?.user_id, null);

      await pool.query(`DELETE FROM meetups WHERE id = $1;`, [testMeetupId]);
      await pool.query(`DELETE FROM house_members WHERE id = $1;`, [
        seededMemberId,
      ]);
      await pool.query(`DELETE FROM houses WHERE id = $1;`, [testHouseId]);
    });
  },
);

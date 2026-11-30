// POST /functions/v1/approve-content  (FR-55, FR-56, report Bảng 43, §4.6.3.1)
// in:  { kind: 'task'|'story', id, revision, acknowledged_flags: string[], pages_viewed? }
// out: { id, revision, status: 'approved', approved_at }
// Re-runs the approval rules on the STORED content — the client's button state is not trusted.
// No LLM call, no AI quota.
import { serve, json, readJson, ApiFailure, fromDbError } from '../_shared/http.ts';
import { adminClient, requireCaller, requireChild } from '../_shared/clients.ts';
import { ApproveContentInput } from '../_shared/domain/schemas.ts';
import { evaluateStoryApproval, evaluateTaskApproval } from '../_shared/domain/approval.ts';
import { ageFromBirthYear } from '../_shared/domain/dates.ts';
import type { Flag } from '../_shared/domain/types.ts';

serve(async (req) => {
  const input = ApproveContentInput.safeParse(await readJson(req));
  if (!input.success)
    throw new ApiFailure('INVALID_INPUT', 'Yêu cầu duyệt không hợp lệ', input.error.issues);
  const { kind, id, revision, acknowledged_flags, pages_viewed } = input.data;
  const caller = await requireCaller(req);

  let result;
  if (kind === 'task') {
    const { data: t, error } = await caller.db
      .from('tasks')
      .select(
        'id, child_id, title, revision, status, flags, steps:task_steps(position, text, icon_key)',
      )
      .eq('id', id)
      .order('position', { referencedTable: 'task_steps' })
      .maybeSingle();
    if (error) throw fromDbError(error);
    if (!t) throw new ApiFailure('NOT_OWNER', 'Không tìm thấy việc');
    if (t.revision !== revision)
      throw new ApiFailure('CONFLICT', 'Việc đã thay đổi, hãy kiểm tra lại');
    result = evaluateTaskApproval(
      { title: t.title, steps: t.steps },
      t.flags as Flag[],
      acknowledged_flags,
    );
  } else {
    const { data: s, error } = await caller.db
      .from('stories')
      .select(
        'id, child_id, title, revision, status, flags, pages:story_pages(position, text, icon_key), questions:story_questions(position, prompt, options, correct_index)',
      )
      .eq('id', id)
      .order('position', { referencedTable: 'story_pages' })
      .order('position', { referencedTable: 'story_questions' })
      .maybeSingle();
    if (error) throw fromDbError(error);
    if (!s) throw new ApiFailure('NOT_OWNER', 'Không tìm thấy truyện');
    if (s.revision !== revision)
      throw new ApiFailure('CONFLICT', 'Truyện đã thay đổi, hãy kiểm tra lại');
    const child = await requireChild(caller, s.child_id);
    result = evaluateStoryApproval(
      { title: s.title, pages: s.pages, questions: s.questions },
      { age: ageFromBirthYear(child.birth_year), pronoun: child.pronoun },
      s.flags as Flag[],
      acknowledged_flags,
      pages_viewed ?? 0,
    );
  }

  if (!result.ok)
    throw new ApiFailure('REVIEW_REQUIRED', 'Chưa đủ điều kiện duyệt', { reasons: result.reasons });

  const { data, error } = await adminClient().rpc('approve_content_internal', {
    p_parent: caller.userId,
    p_kind: kind,
    p_id: id,
    p_revision: revision,
    p_flags: result.flags,
  });
  if (error) throw fromDbError(error);
  return json(data);
});

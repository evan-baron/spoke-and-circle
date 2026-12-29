import {
	EMAIL_COLORS,
	escapeHtml,
	FONT_STACK,
	renderButton,
	renderEmailLayout,
	renderParagraph,
} from '@/lib/emailLayout';
import { getSiteUrl, SUPPORT_EMAIL } from '@/lib/siteConfig';
import {
	type EmailStatus,
	sendMail,
	toSingleLine,
} from '@/services/mailService';

interface TeamSubmittedEmail {
	teamId: string;
	teamName: string;
	teamType: string;
	location: string;
	submitterFirstName?: string | null;
	submitterLastName?: string | null;
	submitterEmail?: string | null;
}

interface Detail {
	label: string;
	value: string;
}

function renderDetails(details: Detail[]): string {
	const rows = details
		.map(
			({ label, value }) => `<tr>
<td valign="top" style="padding:0 16px 8px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.5;font-weight:700;color:${EMAIL_COLORS.inkSoft};white-space:nowrap;">${escapeHtml(label)}</td>
<td valign="top" style="padding:0 0 8px;font-family:${FONT_STACK};font-size:16px;line-height:1.5;color:${EMAIL_COLORS.ink};">${escapeHtml(value)}</td>
</tr>`,
		)
		.join('\n');

	return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
${rows}
</table>`;
}

export function buildTeamSubmittedEmailHtml({
	team,
	details,
	reviewUrl,
}: {
	team: string;
	details: Detail[];
	reviewUrl: string;
}): string {
	const bodyHtml = [
		renderParagraph(
			`A new group, &ldquo;${escapeHtml(team)}&rdquo;, was submitted to Spoke &amp; Circle and is waiting for approval.`,
		),
		renderDetails(details),
		renderButton('Review submission', reviewUrl),
		renderParagraph('The Spoke &amp; Circle team', 'margin-bottom:0;'),
	].join('\n');

	return renderEmailLayout({
		title: 'New group submitted to Spoke & Circle',
		bodyHtml,
		footerHtml:
			'You&rsquo;re receiving this because you&rsquo;re on the Spoke &amp; Circle admin team.',
	});
}

export async function sendTeamSubmittedEmail({
	teamId,
	teamName,
	teamType,
	location,
	submitterFirstName,
	submitterLastName,
	submitterEmail,
}: TeamSubmittedEmail): Promise<EmailStatus> {
	const team = toSingleLine(teamName, 100);
	const submitterName = toSingleLine(
		`${submitterFirstName ?? ''} ${submitterLastName ?? ''}`,
		100,
	);
	const submitter =
		submitterEmail ?
			submitterName ? `${submitterName} (${submitterEmail})`
			:	submitterEmail
		:	'Anonymous';
	const reviewUrl = `${getSiteUrl()}/admin/pending/${encodeURIComponent(teamId)}`;

	const details: Detail[] = [
		{ label: 'Group', value: team },
		{ label: 'Type', value: toSingleLine(teamType, 50) },
		{ label: 'Location', value: toSingleLine(location, 100) },
		{ label: 'Submitted by', value: submitter },
	];

	const lines = [
		'A new group was submitted to Spoke & Circle and is waiting for approval.',
		'',
		...details.map(({ label, value }) => `${label}: ${value}`),
		'',
		`Review submission: ${reviewUrl}`,
		'',
		'The Spoke & Circle team',
	];

	return sendMail({
		to: SUPPORT_EMAIL,
		...(submitterEmail ? { replyTo: submitterEmail } : {}),
		subject: `New group submitted: ${team}`,
		text: lines.join('\n'),
		html: buildTeamSubmittedEmailHtml({ team, details, reviewUrl }),
		limits: { global: 'email-contact-global' },
	});
}

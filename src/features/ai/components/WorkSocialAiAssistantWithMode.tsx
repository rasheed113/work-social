import { WorkSocialAiAssistant as BaseWorkSocialAiAssistant } from './WorkSocialAiAssistant';

interface Props {
  profileId: string;
  accountMode: 'salary_person' | 'contract' | 'contractor';
  embedded?: boolean;
  active?: boolean;
}

/**
 * Work Social AI is online-only. Keep the established assistant, conversation
 * history, account-mode isolation, voice controls and confirmation flow.
 * Local-model selection/preparation and automatic fallback controls are retired.
 */
export function WorkSocialAiAssistant({ profileId, accountMode, embedded = false, active = true }: Props) {
  return (
    <BaseWorkSocialAiAssistant
      key={`${profileId}:${accountMode}`}
      profileId={profileId}
      mode="online"
      accountMode={accountMode}
      embedded={embedded}
      active={active}
    />
  );
}

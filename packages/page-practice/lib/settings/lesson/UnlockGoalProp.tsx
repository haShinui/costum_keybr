import { lessonProps, UnlockGoal } from "@keybr/lesson";
import { useSettings } from "@keybr/settings";
import {
  Description,
  Explainer,
  Field,
  FieldList,
  RadioBox,
} from "@keybr/widget";
import { type ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";

export function UnlockGoalProp(): ReactNode {
  const { formatMessage } = useIntl();
  const { settings, updateSettings } = useSettings();
  const unlockGoal = settings.get(lessonProps.guided.unlockGoal);
  const select = (value: UnlockGoal) => {
    updateSettings(settings.set(lessonProps.guided.unlockGoal, value));
  };
  return (
    <>
      <FieldList>
        <Field>
          <FormattedMessage
            id="t_Unlock_next_key_when:"
            defaultMessage="Unlock the next key when:"
          />
        </Field>
        <Field>
          <RadioBox
            label={formatMessage({
              id: "t_unlock_Accuracy",
              defaultMessage: "Accuracy",
            })}
            name="unlock-goal"
            checked={unlockGoal === UnlockGoal.Accuracy}
            onSelect={() => {
              select(UnlockGoal.Accuracy);
            }}
          />
        </Field>
        <Field>
          <RadioBox
            label={formatMessage({
              id: "t_unlock_Speed",
              defaultMessage: "Speed",
            })}
            name="unlock-goal"
            checked={unlockGoal === UnlockGoal.Speed}
            onSelect={() => {
              select(UnlockGoal.Speed);
            }}
          />
        </Field>
        <Field>
          <RadioBox
            label={formatMessage({
              id: "t_unlock_Both",
              defaultMessage: "Accuracy and speed",
            })}
            name="unlock-goal"
            checked={unlockGoal === UnlockGoal.Both}
            onSelect={() => {
              select(UnlockGoal.Both);
            }}
          />
        </Field>
      </FieldList>
      <Explainer>
        <Description>
          <FormattedMessage
            id="settings.unlockGoal.description"
            defaultMessage="Choose what your letters must reach before the next letter is unlocked. Accuracy: the target accuracy, then lessons train your slowest letters toward the target speed. Speed: the target speed, like the original keybr. Accuracy and speed: both targets at the same time."
          />
        </Description>
      </Explainer>
    </>
  );
}

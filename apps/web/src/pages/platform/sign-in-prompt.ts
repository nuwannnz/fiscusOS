/**
 * Lets an action ask the person to sign in again over the page they are on.
 * `PlatformPages` shows the question and gives the answer.
 */
export class SignInPrompt {
  /** Who the page was loaded for, and so who its forms belong to. */
  userId: string | undefined;
  #answer: PromiseWithResolvers<boolean> | undefined;
  #onChange: (() => void) | undefined;

  /** Says whether someone signed in. Calls made together share one answer. */
  ask(): Promise<boolean> {
    // With no page to show the question, nobody could answer it.
    if (!this.#onChange) return Promise.resolve(false);
    this.#answer ??= Promise.withResolvers<boolean>();
    this.#onChange();
    return this.#answer.promise;
  }

  readonly answer = (isSignedIn: boolean) => {
    this.#answer?.resolve(isSignedIn);
    this.#answer = undefined;
    this.#onChange?.();
  };

  readonly isOpen = () => this.#answer !== undefined;

  readonly subscribe = (onChange: () => void) => {
    this.#onChange = onChange;
    return () => {
      this.#onChange = undefined;
    };
  };
}

export const signInPrompt = new SignInPrompt();

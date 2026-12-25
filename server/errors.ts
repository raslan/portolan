import type { Failure } from "../shared/library.ts";

type Replaced = NonNullable<Failure["replaces"]>;

/** A failure the person using the page can understand. The message is shown to them. */
export class Refusal extends Error {}

export class NotFound extends Refusal {}
export class NameTaken extends Refusal {}
export class NotAnImage extends Refusal {}
export class NoPictureThere extends Refusal {}
export class TooLarge extends Refusal {}
export class NotLoggedIn extends Refusal {}
export class WrongPassword extends Refusal {}
export class TooManyAttempts extends Refusal {}
export class PasswordExists extends Refusal {}

/** Servers cannot be brought together or taken apart like this. */
export class GroupProblem extends Refusal {}
export class ServerUnreachable extends Refusal {}
/** A request from a machine that does not have the key, or is not in the list. */
export class NotInGroup extends Refusal {}
/** A request from a machine that was taken out of the group. */
export class RemovedFromGroup extends Refusal {}

/** Joining would lose links that the owner has not agreed to lose. */
export class LosesLinks extends Refusal {
  readonly replaces: Replaced;

  constructor(replaces: Replaced) {
    super(`The ${replaces.links} links on ${replaces.server} would be replaced.`);
    this.replaces = replaces;
  }
}

/** Another machine answered with a refusal of its own. */
export class ServerRefuses extends Refusal {
  readonly failure: Failure;
  readonly status: number;

  constructor(failure: Failure, status: number) {
    super(failure.message);
    this.failure = failure;
    this.status = status;
  }
}

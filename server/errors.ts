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

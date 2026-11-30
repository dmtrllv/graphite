import { observable } from "@graphite/reactive";
import { Window } from "./window";

export type ConfirmProps = {
	message: string;
	onResponse: (confirmed: boolean) => any;
	confirmText?: string;
	cancelText?: string;
}

@observable
export class ConfirmWindow extends Window<ConfirmProps> {
	public override accessor title: string = "Confirm";

	public override matches(props: ConfirmProps) {
		return this.props.message === props.message;
	}

	protected override render({ message, onResponse, confirmText = "Confirm", cancelText = "Cancel" }: ConfirmProps) {
		const respond = (confirmed: boolean) => {
			this.close();
			onResponse(confirmed);
		};

		return (
			<div className="confirm-window">
				<div className="message">{message}</div>
				<button className="Confirm" onClick={() => respond(true)}>{confirmText}</button>
				<button className="message" onClick={() => respond(false)}>{cancelText}</button>
			</div>
		);
	}
}
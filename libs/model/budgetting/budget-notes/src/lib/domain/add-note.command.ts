export class AddNoteToBudgetCommand {
  constructor(
    public readonly budgetId: string,
    public readonly noteContent: string,
    public readonly authorId: string,
    public readonly date: Date = new Date()
  ) {}
}

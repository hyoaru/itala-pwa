import type {
  CategoryPage,
  CategoryQuery,
  CategoryRepository,
} from "@/application/ports/category-repository";
import {
  CategoryAlreadyExistsError,
  CategoryNotFoundError,
} from "@/application/ports/category-repository";
import type { TransactionType } from "@/domain/value-objects";
import { Category } from "@/domain/entities";
import { mockCategories } from "./seed";

export class MockCategoryRepository implements CategoryRepository {
  private categories: Category[];
  private nextId: number;

  public constructor() {
    this.categories = mockCategories();
    this.nextId = 1;
  }

  public async create(
    name: string,
    transactionType: TransactionType,
  ): Promise<string> {
    const exists = this.categories.some(
      (category) => category.name.toLowerCase() === name.trim().toLowerCase(),
    );
    if (exists) throw new CategoryAlreadyExistsError(name);

    const id = `mock-category-${this.nextId++}`;
    const now = new Date();
    this.categories.push(
      new Category({
        id,
        name: name.trim(),
        transactionType,
        createdAt: now,
        updatedAt: now,
      }),
    );
    return id;
  }

  public async findOne(id: string): Promise<Category> {
    const category = this.categories.find((item) => item.id === id);
    if (!category) throw new CategoryNotFoundError(id);
    return category;
  }

  public async find(query?: CategoryQuery): Promise<CategoryPage> {
    let items = this.categories;
    if (query?.name) {
      const needle = query.name.toLowerCase();
      items = items.filter((item) => item.name.toLowerCase().includes(needle));
    }
    if (query?.transactionType) {
      items = items.filter(
        (item) => item.transactionType === query.transactionType,
      );
    }
    return { items, nextCursor: null };
  }

  public async update(id: string, name: string): Promise<void> {
    const category = await this.findOne(id);
    const index = this.categories.indexOf(category);
    this.categories[index] = new Category({
      id: category.id,
      name: name.trim(),
      transactionType: category.transactionType,
      createdAt: category.createdAt,
      updatedAt: new Date(),
    });
  }

  public async delete(id: string): Promise<void> {
    const category = await this.findOne(id);
    this.categories.splice(this.categories.indexOf(category), 1);
  }
}

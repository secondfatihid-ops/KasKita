import type { CategoryInput } from './category.dto.js';
import { CategoryRepository } from './category.repository.js';

export class CategoryService {
    constructor(private readonly categoryRepository = new CategoryRepository()) {}

    getAll() {
        return this.categoryRepository.findAll();
    }

    getById(id: number) {
        return this.categoryRepository.findById(id);
    }

    getTypes() {
        return this.categoryRepository.findTypes();
    }

    ensureDefaultTypes() {
        return this.categoryRepository.ensureDefaultTypes();
    }

    create(input: CategoryInput) {
        return this.categoryRepository.create(input);
    }

    update(id: number, input: CategoryInput) {
        return this.categoryRepository.update(id, input);
    }

    delete(id: number) {
        return this.categoryRepository.delete(id);
    }
}

export const categoryService = new CategoryService();

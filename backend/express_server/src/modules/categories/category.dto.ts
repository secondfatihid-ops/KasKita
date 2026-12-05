import { parseId, parseName, requireObject } from '../../utils/validation.js';

export interface CategoryInput {
    name: string;
    typeId: number;
}

export const parseCategoryInput = (body: unknown): CategoryInput => {
    const input = requireObject(body);
    return {
        name: parseName(input.name, 'Category name'),
        typeId: parseId(input.typeId)
    };
};

import type { RequestHandler } from 'express';

import { categoryService } from './category.service.js';
import { parseCategoryInput } from './category.dto.js';
import { HttpError } from '../../utils/http-error.js';
import { parseId } from '../../utils/validation.js';
import { sendSuccess } from '../../utils/response.js';

export const getCategories: RequestHandler = async (_req, res) => {
    sendSuccess(res, 200, 'Categories retrieved successfully.', await categoryService.getAll());
};

export const getTransactionTypes: RequestHandler = async (_req, res) => {
    sendSuccess(
        res,
        200,
        'Transaction types retrieved successfully.',
        await categoryService.getTypes()
    );
};

export const getCategory: RequestHandler = async (req, res) => {
    const category = await categoryService.getById(parseId(req.params.id));
    if (!category) {
        throw new HttpError(404, 'Category not found.');
    }

    sendSuccess(res, 200, 'Category retrieved successfully.', category);
};

export const createCategory: RequestHandler = async (req, res) => {
    const category = await categoryService.create(parseCategoryInput(req.body));
    sendSuccess(res, 201, 'Category created successfully.', category);
};

export const updateCategory: RequestHandler = async (req, res) => {
    const category = await categoryService.update(
        parseId(req.params.id),
        parseCategoryInput(req.body)
    );
    sendSuccess(res, 200, 'Category updated successfully.', category);
};

export const deleteCategory: RequestHandler = async (req, res) => {
    await categoryService.delete(parseId(req.params.id));
    sendSuccess(res, 200, 'Category deleted successfully.', null);
};

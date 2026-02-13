import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { RowDataPacket } from 'mysql2';

// Generate a 3-letter prefix from category name
function generatePrefix(name: string): string {
    const cleaned = name.trim().toUpperCase();
    const words = cleaned.split(/\s+/);

    if (words.length >= 3) {
        // Take first letter of each of the first 3 words
        return words.slice(0, 3).map(w => w[0]).join('');
    } else if (words.length === 2) {
        // First 2 letters of first word + first letter of second word
        return words[0].substring(0, 2) + words[1][0];
    } else {
        // Take first 3 letters
        return cleaned.substring(0, 3);
    }
}

export async function GET(request: NextRequest) {
    const categoryId = request.nextUrl.searchParams.get('category_id');

    if (!categoryId) {
        return NextResponse.json({ error: 'category_id is required' }, { status: 400 });
    }

    try {
        // Get category name
        const [catRows] = await pool.query<RowDataPacket[]>(
            'SELECT name FROM categories WHERE id = ?',
            [categoryId]
        );

        if ((catRows as RowDataPacket[]).length === 0) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        const prefix = generatePrefix(catRows[0].name);

        // Find the highest existing code with this prefix
        const [codeRows] = await pool.query<RowDataPacket[]>(
            "SELECT code FROM items WHERE code LIKE ? ORDER BY code DESC LIMIT 1",
            [`${prefix}-%`]
        );

        let nextNumber = 1;
        if ((codeRows as RowDataPacket[]).length > 0) {
            const lastCode = codeRows[0].code as string;
            const parts = lastCode.split('-');
            if (parts.length >= 2) {
                const lastNum = parseInt(parts[parts.length - 1], 10);
                if (!isNaN(lastNum)) {
                    nextNumber = lastNum + 1;
                }
            }
        }

        const nextCode = `${prefix}-${String(nextNumber).padStart(3, '0')}`;

        return NextResponse.json({ code: nextCode, prefix });
    } catch (error) {
        console.error('GET /api/items/next-code error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
    try {
        const [rows] = await pool.query('SELECT * FROM categories ORDER BY name ASC');
        return NextResponse.json(rows);
    } catch (error) {
        console.error('GET /api/categories error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { name, description } = body;
        const [result] = await pool.query(
            'INSERT INTO categories (name, description) VALUES (?, ?)',
            [name, description || null]
        );
        return NextResponse.json({ success: true, result }, { status: 201 });
    } catch (error) {
        console.error('POST /api/categories error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

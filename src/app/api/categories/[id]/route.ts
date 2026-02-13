import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json();
        const { name, description } = body;
        await pool.query('UPDATE categories SET name=?, description=? WHERE id=?', [name, description || null, id]);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('PUT /api/categories/[id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        await pool.query('DELETE FROM categories WHERE id = ?', [id]);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('DELETE /api/categories/[id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

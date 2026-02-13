import pool from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const [rows] = await pool.query(
            `SELECT i.*, c.name as category_name, l.name as location_name 
       FROM items i 
       LEFT JOIN categories c ON i.category_id = c.id 
       LEFT JOIN locations l ON i.location_id = l.id 
       WHERE i.id = ?`,
            [id]
        );
        const items = rows as Record<string, unknown>[];
        if (items.length === 0) {
            return NextResponse.json({ error: 'Item not found' }, { status: 404 });
        }
        return NextResponse.json(items[0]);
    } catch (error) {
        console.error('GET /api/items/[id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json();
        const { code, barcode, name, category_id, location_id, quantity, unit, condition, purchase_price, purchase_date, description } = body;

        await pool.query(
            `UPDATE items SET code=?, barcode=?, name=?, category_id=?, location_id=?, quantity=?, unit=?, \`condition\`=?, purchase_price=?, purchase_date=?, description=? WHERE id=?`,
            [code, barcode || null, name, category_id || null, location_id || null, quantity || 0, unit || 'unit', condition || 'baik', purchase_price || 0, purchase_date || null, description || null, id]
        );

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('PUT /api/items/[id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        await pool.query('DELETE FROM items WHERE id = ?', [id]);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('DELETE /api/items/[id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Get poll ID from URL
    const { id } = await params;

    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "Invalid poll ID" },
        { status: 400 }
      );
    }

    // 2. Get selected option from request body
    const body = await request.json().catch(() => null);

    const optionId =
      typeof body?.optionId === "string"
        ? body.optionId
        : "";

    if (!UUID_REGEX.test(optionId)) {
      return NextResponse.json(
        { error: "Invalid option ID" },
        { status: 400 }
      );
    }

    // 3. Get or create anonymous voter ID
    const cookieStore = await cookies();

    const existingVoterId =
      cookieStore.get("poll_voter_id")?.value;

    const isNewVoter =
      !existingVoterId ||
      !UUID_REGEX.test(existingVoterId);

    const voterId = isNewVoter
      ? randomUUID()
      : existingVoterId;

    const supabase = createSupabaseAdmin();

    // 4. Check whether option belongs to this poll
    const { data: option, error: optionError } =
      await supabase
        .from("options")
        .select("id")
        .eq("id", optionId)
        .eq("poll_id", id)
        .maybeSingle();

    if (optionError) {
      console.error("Check option error:", optionError);

      return NextResponse.json(
        { error: "Failed to validate option" },
        { status: 500 }
      );
    }

    if (!option) {
      return NextResponse.json(
        { error: "Option does not belong to this poll" },
        { status: 400 }
      );
    }

    // 5. Insert vote
    const { error: voteError } = await supabase
      .from("votes")
      .insert({
        poll_id: id,
        option_id: optionId,
        voter_id: voterId,
      });

    if (voteError) {
      // Unique constraint: voter has already voted
      if (voteError.code === "23505") {
        return NextResponse.json(
          { error: "You have already voted" },
          { status: 409 }
        );
      }

      console.error("Vote error:", voteError);

      return NextResponse.json(
        { error: "Failed to submit vote" },
        { status: 500 }
      );
    }

    // 6. Return success and save voter cookie
    const response = NextResponse.json({
      message: "Vote submitted successfully",
      optionId,
    });

    if (isNewVoter) {
      response.cookies.set("poll_voter_id", voterId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }

    return response;
  } catch (error) {
    console.error("Vote error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

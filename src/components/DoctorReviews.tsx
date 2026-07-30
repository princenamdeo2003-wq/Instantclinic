import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Review = {
  id: string;
  doctor_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
};

const MAX_COMMENT = 600;

function Stars({
  value,
  onChange,
  size = "w-4 h-4",
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: string;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= value;
        const cls = `${size} ${filled ? "fill-primary text-primary" : "text-muted-foreground/40"}`;
        return onChange ? (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`Rate ${n} star${n > 1 ? "s" : ""}`}
            className="p-0.5 hover:scale-110 transition-transform"
          >
            <Star className={cls} />
          </button>
        ) : (
          <Star key={n} className={cls} aria-hidden />
        );
      })}
    </div>
  );
}

const DoctorReviews = ({ doctorId, doctorName }: { doctorId: string; doctorName?: string }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [canReview, setCanReview] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const [myReviewId, setMyReviewId] = useState<string | null>(null);

  const load = useCallback(async (uid?: string | null) => {
    const { data } = await supabase
      .from("doctor_reviews")
      .select("id, doctor_id, rating, comment, created_at")
      .eq("doctor_id", doctorId)
      .order("created_at", { ascending: false });
    setReviews((data as Review[]) ?? []);
    if (uid) {
      const { data: mine } = await supabase
        .from("doctor_reviews")
        .select("id")
        .eq("doctor_id", doctorId)
        .eq("patient_user_id", uid)
        .maybeSingle();
      setMyReviewId(mine?.id ?? null);
    }
    setLoading(false);
  }, [doctorId]);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id ?? null;
      setUserId(uid);
      if (uid) {
        const { data: ok } = await supabase.rpc("patient_had_appointment_with_doctor", {
          _user: uid,
          _doctor: doctorId,
        });
        setCanReview(Boolean(ok));
      }
      await load(uid);
    })();
  }, [doctorId, load]);

  const myReview = myReviewId ? reviews.find((r) => r.id === myReviewId) : undefined;

  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating);
      setComment(myReview.comment ?? "");
    }
  }, [myReview?.id]);

  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;

  const submit = async () => {
    if (!userId) return;
    if (rating < 1 || rating > 5) {
      toast.error("Please pick a star rating");
      return;
    }
    const text = comment.trim().slice(0, MAX_COMMENT);
    setSaving(true);
    const { error } = await supabase
      .from("doctor_reviews")
      .upsert(
        { doctor_id: doctorId, patient_user_id: userId, rating, comment: text || null },
        { onConflict: "doctor_id,patient_user_id" }
      );
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(myReview ? "Review updated" : "Thanks for your review!");
    load(userId);
  };

  const remove = async () => {
    if (!myReview) return;
    const { error } = await supabase.from("doctor_reviews").delete().eq("id", myReview.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setRating(0);
    setComment("");
    toast.success("Review removed");
    load(userId);
  };

  return (
    <section className="mt-10" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <h2 id="reviews-heading" className="font-display text-xl font-semibold">
          Patient reviews{doctorName ? ` for Dr. ${doctorName}` : ""}
        </h2>
        {count > 0 && (
          <div className="flex items-center gap-2">
            <Stars value={Math.round(avg)} />
            <span className="text-sm text-muted-foreground">
              {avg.toFixed(1)} · {count} review{count > 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading reviews…
        </div>
      ) : (
        <>
          {userId && canReview ? (
            <Card className="p-4 mb-5">
              <div className="text-sm font-medium mb-2">
                {myReview ? "Edit your review" : "Rate your consultation"}
              </div>
              <Stars value={rating} onChange={setRating} size="w-6 h-6" />
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
                placeholder="Share how your consultation went (optional)"
                className="mt-3"
                rows={3}
              />
              <div className="text-[11px] text-muted-foreground mt-1">
                {comment.length}/{MAX_COMMENT}
              </div>
              <div className="flex gap-2 mt-3">
                <Button onClick={submit} disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {myReview ? "Update review" : "Submit review"}
                </Button>
                {myReview && (
                  <Button variant="ghost" onClick={remove}>
                    <Trash2 className="w-4 h-4" /> Delete
                  </Button>
                )}
              </div>
            </Card>
          ) : (
            <p className="text-sm text-muted-foreground mb-5">
              {userId
                ? "Only patients who have completed a consultation with this doctor can leave a review."
                : "Sign in as a patient after your consultation to leave a review."}
            </p>
          )}

          {count === 0 ? (
            <p className="text-sm text-muted-foreground">No reviews yet — be the first to share your experience.</p>
          ) : (
            <ul className="space-y-3">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={r.rating} />
                    <span className="text-xs text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {r.patient_user_id === userId ? "Your review" : "Verified patient"}
                  </div>
                  {r.comment && <p className="text-sm mt-2 leading-relaxed">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
};

export default DoctorReviews;

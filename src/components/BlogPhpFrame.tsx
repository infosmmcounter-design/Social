/** Full PHP landing page inside an iframe (safe server interpreter). */
export function BlogPhpFrame({
  postId,
  title,
}: {
  postId: number;
  title: string;
}) {
  const src = `/api/blog/${postId}/render`;
  return (
    <div className="blog-php-frame-wrap">
      <iframe
        className="blog-php-frame"
        title={title || "PHP blog"}
        src={src}
        loading="eager"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <p className="sm mut blog-php-frame-note">
        <a href={src} target="_blank" rel="noopener noreferrer">
          Open full PHP page
        </a>
      </p>
    </div>
  );
}
